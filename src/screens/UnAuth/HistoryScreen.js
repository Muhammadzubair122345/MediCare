import React, { useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Platform, StatusBar,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';

// ─── Design Tokens ───────────────────────────────────────────────
const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const BG = '#F2F5F9';
const WHITE = '#FFFFFF';
const GREEN = '#22C55E';
const RED = '#EF4444';
const AMBER = '#F59E0B';

const STORAGE_KEY = '@medicare_meds';
const DAYS = 30; // fixed one month range

// ─── Helpers ─────────────────────────────────────────────────────
const fmt = (date, opts) => date.toLocaleDateString('en-US', opts);
const dayLabel = (date) => fmt(date, { weekday: 'short' }).slice(0, 1); // M T W …

// Generate mock dose logs seeded from stored meds
const seedHistory = (meds) => {
    const logs = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    meds.forEach(med => {
        if (!med.times?.length) return;
        for (let d = 89; d >= 0; d--) {
            const day = new Date(today);
            day.setDate(day.getDate() - d);
            med.times.forEach(t => {
                const rand = Math.random();
                const status = rand > 0.80 ? 'missed' : rand > 0.92 ? 'late' : 'taken';
                logs.push({
                    id: `${med.id}_${day.toISOString().slice(0, 10)}_${t}`,
                    medId: med.id,
                    medName: med.name,
                    medColor: med.color,
                    date: day.toISOString().slice(0, 10),   // "YYYY-MM-DD"
                    time: t,
                    status,
                });
            });
        }
    });
    return logs;
};

// Build per-day adherence stats from logs
const buildDayStats = (logs, days) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const map = {};
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        map[key] = { date: d, taken: 0, total: 0 };
    }

    logs.forEach(l => {
        if (!map[l.date]) return;
        map[l.date].total++;
        if (l.status === 'taken' || l.status === 'late') map[l.date].taken++;
    });

    return Object.values(map);
};

// ─── Bar Chart ───────────────────────────────────────────────────
const MAX_BARS = 14; // show last N days in chart

const BarChart = ({ dayStats }) => {
    const bars = dayStats.slice(-MAX_BARS);
    const maxTotal = Math.max(...bars.map(d => d.total), 1);

    return (
        <View style={chartStyles.wrap}>
            <View style={chartStyles.grid}>
                {[100, 75, 50, 25].map(v => (
                    <View key={v} style={chartStyles.gridLine}>
                        <Text style={chartStyles.gridLabel}>{v}%</Text>
                        <View style={chartStyles.gridDash} />
                    </View>
                ))}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={chartStyles.barRow}>
                {bars.map((d, i) => {
                    const pct = d.total === 0 ? 0 : Math.round((d.taken / d.total) * 100);
                    const barH = Math.max(4, (pct / 100) * 120);
                    const barColor = pct >= 75 ? GREEN : pct >= 50 ? AMBER : pct === 0 ? '#DDE6F0' : RED;
                    const isToday = d.date.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);
                    return (
                        <View key={i} style={chartStyles.barCol}>
                            <View style={chartStyles.barBg}>
                                <View style={[chartStyles.bar, { height: barH, backgroundColor: barColor }]} />
                            </View>
                            <Text style={[chartStyles.barLabel, isToday && { color: MINT, fontWeight: '800' }]}>
                                {dayLabel(d.date)}
                            </Text>
                            {isToday && <View style={chartStyles.todayDot} />}
                        </View>
                    );
                })}
            </ScrollView>
        </View>
    );
};

const chartStyles = StyleSheet.create({
    wrap: { backgroundColor: WHITE, borderRadius: 20, padding: 16, marginBottom: 20, overflow: 'hidden' },
    grid: { position: 'relative', height: 120, marginLeft: 32, marginBottom: 8 },
    gridLine: { position: 'absolute', flexDirection: 'row', alignItems: 'center', left: -32, right: 0 },
    gridLabel: { fontSize: 9, color: SLATE, width: 28, textAlign: 'right', marginRight: 4 },
    gridDash: { flex: 1, height: 1, borderWidth: 0.5, borderColor: '#EEF2F7', borderStyle: 'dashed' },
    barRow: { paddingHorizontal: 4, paddingTop: 4, alignItems: 'flex-end', gap: 6 },
    barCol: { alignItems: 'center', width: 28 },
    barBg: { height: 120, justifyContent: 'flex-end' },
    bar: { width: 16, borderRadius: 8 },
    barLabel: { fontSize: 10, color: SLATE, marginTop: 6 },
    todayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: MINT, marginTop: 2 },
});

// ─── Log Entry ───────────────────────────────────────────────────
const STATUS_CFG = {
    taken: { icon: 'checkmark-circle', label: 'Taken', bg: '#F0FDF4', txt: GREEN },
    missed: { icon: 'close-circle', label: 'Missed', bg: '#FEF2F2', txt: RED },
    late: { icon: 'time', label: 'Late', bg: '#FFFBEB', txt: AMBER },
};

const LogEntry = ({ entry }) => {
    const cfg = STATUS_CFG[entry.status] ?? STATUS_CFG.taken;
    return (
        <View style={logStyles.row}>
            <View style={[logStyles.dot, { backgroundColor: entry.medColor }]} />
            <View style={logStyles.info}>
                <Text style={logStyles.medName}>{entry.medName}</Text>
                <Text style={logStyles.time}>{entry.time}</Text>
            </View>
            <View style={[logStyles.badge, { backgroundColor: cfg.bg }]}>
                <Icon name={cfg.icon} size={14} color={cfg.txt} />
                <Text style={[logStyles.badgeText, { color: cfg.txt }]}>{cfg.label}</Text>
            </View>
        </View>
    );
};

const logStyles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
    dot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
    info: { flex: 1 },
    medName: { fontSize: 14, fontWeight: '700', color: NAVY, marginBottom: 1 },
    time: { fontSize: 12, color: SLATE },
    badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
    badgeText: { fontSize: 12, fontWeight: '700' },
});

// ─── Main Screen ─────────────────────────────────────────────────
const HistoryScreen = () => {
    // fixed one-month view
    const [logs, setLogs] = useState([]);
    const [dayStats, setDayStats] = useState([]);

    useFocusEffect(
        useCallback(() => {
            const user = auth().currentUser;
            if (!user) return;

            const cutoff = new Date();
            cutoff.setDate(cutoff.getDate() - DAYS);
            const cutoffIso = cutoff.toISOString().slice(0, 10);

            const histRef = firestore().collection('users').doc(user.uid).collection('doseHistory');
            // query recent history only
            const q = histRef.where('date', '>=', cutoffIso).orderBy('date', 'desc');

            const unsubscribe = q.onSnapshot(snap => {
                try {
                    const history = [];
                    snap.forEach(d => {
                        const raw = d.data();
                        if (!raw || !raw.date) return;
                        let dateStr = raw.date;
                        // normalize Firestore Timestamp or Date to YYYY-MM-DD
                        if (raw.date && typeof raw.date === 'object') {
                            if (raw.date.toDate) {
                                dateStr = raw.date.toDate().toISOString().slice(0, 10);
                            } else if (raw.date instanceof Date) {
                                dateStr = raw.date.toISOString().slice(0, 10);
                            } else {
                                dateStr = String(raw.date);
                            }
                        }
                        if (dateStr >= cutoffIso) {
                            history.push({ id: d.id, ...raw, date: dateStr });
                        }
                    });
                    history.sort((a, b) => {
                        if (a.date !== b.date) return b.date.localeCompare(a.date);
                        return (b.time || '').localeCompare(a.time || '');
                    });
                    setLogs(history);
                    setDayStats(buildDayStats(history, DAYS));
                } catch (e) {
                    setLogs([]);
                    setDayStats(buildDayStats([], DAYS));
                }
            }, err => {
                setLogs([]);
                setDayStats(buildDayStats([], DAYS));
            });

            return () => unsubscribe();
        }, [])
    );

    // Filter logs to selected range
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - DAYS);
    const periodLogs = logs.filter(l => new Date(l.date) >= cutoff);
    const totalTaken = periodLogs.filter(l => l.status === 'taken' || l.status === 'late').length;
    const totalMissed = periodLogs.filter(l => l.status === 'missed').length;
    const adherence = periodLogs.length === 0 ? 0 : Math.round((totalTaken / periodLogs.length) * 100);

    // Group by date descending
    const grouped = {};
    [...periodLogs].sort((a, b) => b.date.localeCompare(a.date)).forEach(l => {
        if (!grouped[l.date]) grouped[l.date] = [];
        grouped[l.date].push(l);
    });
    const groupedDates = Object.keys(grouped);

    const dateHeader = (iso) => {
        const d = new Date(iso + 'T00:00:00');
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const yest = new Date(today); yest.setDate(today.getDate() - 1);
        if (d.getTime() === today.getTime()) return 'Today';
        if (d.getTime() === yest.getTime()) return 'Yesterday';
        return fmt(d, { weekday: 'long', month: 'short', day: 'numeric' });
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor={NAVY} />

            {/* ── Fixed header ── */}
            <View style={styles.header}>
                <View style={styles.blob} />
                <View style={styles.statusSpacer} />
                <Text style={styles.screenLabel}>HISTORY</Text>
                <Text style={styles.screenTitle}>Dose Tracking</Text>

                {/* Showing last 1 month */}
            </View>

            {/* ── Scrollable body ── */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

                {/* Summary stat cards */}
                <View style={styles.statsRow}>
                    <View style={[styles.statCard, { borderTopColor: GREEN }]}>
                        <View style={[styles.statIconWrap, { backgroundColor: '#F0FDF4' }]}>
                            <Icon name="checkmark-circle" size={22} color={GREEN} />
                        </View>
                        <Text style={[styles.statNum, { color: GREEN }]}>{totalTaken}</Text>
                        <Text style={styles.statLabel}>Taken</Text>
                    </View>
                    <View style={[styles.statCard, { borderTopColor: RED }]}>
                        <View style={[styles.statIconWrap, { backgroundColor: '#FEF2F2' }]}>
                            <Icon name="close-circle" size={22} color={RED} />
                        </View>
                        <Text style={[styles.statNum, { color: RED }]}>{totalMissed}</Text>
                        <Text style={styles.statLabel}>Missed</Text>
                    </View>
                    <View style={[styles.statCard, { borderTopColor: MINT }]}>
                        <View style={[styles.statIconWrap, { backgroundColor: 'rgba(0,201,167,0.12)' }]}>
                            <Icon name="stats-chart" size={22} color={MINT} />
                        </View>
                        <Text style={[styles.statNum, { color: MINT }]}>{adherence}%</Text>
                        <Text style={styles.statLabel}>Adherence</Text>
                    </View>
                </View>

                {/* Dose log list: always show one card per day for the last DAYS */}
                {(() => {
                    const dateList = [];
                    for (let i = 0; i < DAYS; i++) {
                        const d = new Date();
                        d.setDate(d.getDate() - i);
                        dateList.push(d.toISOString().slice(0, 10));
                    }
                    return dateList.map(d => {
                        const entries = grouped[d] || [];
                        return (
                            <View key={d} style={styles.dateGroup}>
                                <Text style={styles.dateHeader}>{dateHeader(d)}</Text>
                                <View style={styles.dateCard}>
                                    {entries.length === 0 ? (
                                        <View style={{ padding: 18, alignItems: 'center' }}>
                                            <Text style={{ color: SLATE }}>No doses recorded</Text>
                                        </View>
                                    ) : (
                                        entries.map((entry, idx) => (
                                            <View key={entry.id}>
                                                <LogEntry entry={entry} />
                                                {idx < entries.length - 1 && <View style={styles.divider} />}
                                            </View>
                                        ))
                                    )}
                                </View>
                            </View>
                        );
                    });
                })()}
            </ScrollView>
        </View>
    );
};

export default HistoryScreen;

// ─── Styles ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: BG },

    header: {
        backgroundColor: NAVY,
        paddingHorizontal: 24,
        paddingBottom: 20,
        overflow: 'hidden',
    },
    blob: {
        position: 'absolute',
        width: 200, height: 200, borderRadius: 100,
        backgroundColor: MINT, opacity: 0.10,
        top: -60, right: -40,
    },
    statusSpacer: { height: Platform.OS === 'android' ? 48 : 52 },
    screenLabel: {
        fontSize: 11, fontWeight: '700',
        color: 'rgba(255,255,255,0.45)',
        letterSpacing: 1.2, marginBottom: 4,
    },
    screenTitle: { fontSize: 22, fontWeight: '900', color: WHITE },

    chip: {
        paddingHorizontal: 18, paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    chipActive: { backgroundColor: MINT },
    chipText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.6)' },
    chipTextActive: { color: NAVY },

    scroll: { padding: 24, paddingBottom: 40 },

    statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    statCard: {
        flex: 1, alignItems: 'center',
        backgroundColor: WHITE,
        borderRadius: 16,
        paddingVertical: 16,
        borderTopWidth: 3,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
    },
    statIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
    statNum: { fontSize: 22, fontWeight: '900', marginBottom: 4 },
    statLabel: { fontSize: 11, fontWeight: '600', color: SLATE },

    dateGroup: { marginBottom: 20 },
    dateHeader: { fontSize: 13, fontWeight: '800', color: SLATE, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.6 },
    dateCard: {
        backgroundColor: WHITE,
        borderRadius: 16,
        paddingHorizontal: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
    },
    divider: { height: 1, backgroundColor: '#F1F5F9' },

    empty: { alignItems: 'center', paddingVertical: 60 },
    emptyIcon: { fontSize: 40, marginBottom: 12 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: NAVY, marginBottom: 6 },
    emptySub: { fontSize: 13, color: SLATE, textAlign: 'center', lineHeight: 20 },
});
