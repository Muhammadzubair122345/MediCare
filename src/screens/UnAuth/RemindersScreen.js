import React, { useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Switch, Platform, StatusBar,
} from 'react-native';
import { fetchMedsFromFirebase } from '../../utils/fetchMedsFromFirebase';
import reminderScheduler from '../../utils/reminderScheduler';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import toastUtils from '../../constants/toastUtil';
import { useFocusEffect } from '@react-navigation/native';

// ─── Design Tokens ──────────────────────────────────────────────
const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const BG = '#F2F5F9';
const WHITE = '#FFFFFF';
const BORDER = '#DDE6F0';

// const STORAGE_KEY = '@medicare_meds';
// const REMINDERS_KEY = '@medicare_reminders'; // { [medId]: boolean }

// ─── Time slot ordering for display ─────────────────────────────
const SLOT_ORDER = ['Morning', 'Afternoon', 'Evening', 'Night'];
// const SLOT_ICONS = { Morning: '🌅', Afternoon: '☀️', Evening: '🌇', Night: '🌙' };
const SLOT_TIMES = { Morning: '8:00 AM', Afternoon: '1:00 PM', Evening: '6:00 PM', Night: '10:00 PM' };

// ─── Group meds by time slot ─────────────────────────────────────
const groupBySlot = (meds) => {
    const groups = {};
    meds.forEach(med => {
        if (med.status === 'Completed') return; // skip completed
        // combine scheduled times and any customTime into a single list
        const timesList = [];
        if (med.customTime) timesList.push(med.customTime);
        if (med.times && Array.isArray(med.times)) timesList.push(...med.times);

        timesList.forEach(t => {
            // t could be "8:00 AM" or "Morning" — normalise
            const slot = SLOT_ORDER.find(s =>
                String(t).toLowerCase().includes(s.toLowerCase()) || SLOT_TIMES[s] === t
            ) ?? t;
            if (!groups[slot]) groups[slot] = [];
            groups[slot].push(med);
        });
    });
    return groups;
};

// ─── Reminder Card ───────────────────────────────────────────────
const ReminderCard = ({ med, active, onToggle, slot }) => (
    <View style={cardStyles.card}>
        <View style={[cardStyles.bar, { backgroundColor: med.color }]} />
        <View style={cardStyles.info}>
            <Text style={cardStyles.name}>{med.name}</Text>
            <Text style={cardStyles.dose}>
                {(() => {
                    const match = String(med.dose).match(/\d+/);
                    return match ? `${match[0]} mg` : 'mg';
                })()}  ·  {slot}  ·  {med.customTime ? med.customTime : (med.times && Array.isArray(med.times) && med.times.length > 0 ? med.times.join(', ') : '')}
            </Text>
        </View>
        <Switch
            value={active}
            onValueChange={onToggle}
            trackColor={{ false: '#DDE6F0', true: MINT }}
            thumbColor={WHITE}
            ios_backgroundColor="#DDE6F0"
        />
    </View>
);

const cardStyles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: WHITE,
        borderRadius: 16,
        marginBottom: 10,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
    },
    bar: { width: 5, alignSelf: 'stretch' },
    info: { flex: 1, paddingVertical: 16, paddingHorizontal: 14 },
    name: { fontSize: 15, fontWeight: '700', color: NAVY, marginBottom: 3 },
    dose: { fontSize: 13, color: SLATE },
});

// ─── Main Screen ─────────────────────────────────────────────────
const RemindersScreen = () => {
    const [groups, setGroups] = useState({});
    const [reminders, setReminders] = useState({});
    const [today, setToday] = useState('');

    useFocusEffect(
        useCallback(() => {
            const now = new Date();
            setToday(now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));

            (async () => {
                try {
                    const meds = await fetchMedsFromFirebase();
                    setGroups(groupBySlot(meds));
                    // Load persisted reminder toggles (per-user) and schedule only enabled meds
                    const user = auth().currentUser;
                    let persisted = {};
                    if (user) {
                        try {
                            const doc = await firestore().collection('users').doc(user.uid).get();
                            const data = doc.exists ? doc.data() : {};
                            persisted = data.reminders || {};
                        } catch (e) {
                            persisted = {};
                        }
                    }

                    const defaults = {};
                    meds.forEach(m => {
                        // prefer persisted setting, otherwise default to true
                        defaults[m.id] = (typeof persisted[m.id] === 'boolean') ? persisted[m.id] : true;
                    });
                    setReminders(defaults);

                    // schedule reminders only for enabled meds
                    meds.forEach(m => {
                        if (defaults[m.id]) reminderScheduler.scheduleForMed(m);
                        else reminderScheduler.cancelForMed(m.id);
                    });
                } catch { /* silent */ }
            })();
        }, [])
    );

    const handleToggle = async (med, val) => {
        const updated = { ...reminders, [med.id]: val };
        setReminders(updated);
        if (val) {
            reminderScheduler.scheduleForMed(med);
        } else {
            reminderScheduler.cancelForMed(med.id);
        }
        // persist toggle to Firestore so setting survives restarts
        try {
            const user = auth().currentUser;
            if (user) {
                await firestore().collection('users').doc(user.uid).set({ reminders: { [med.id]: val } }, { merge: true });
            }
        } catch (e) {
            // show non-blocking toast
            try { toastUtils.showError('Save failed', 'Could not save reminder setting'); } catch (ee) { }
        }
    };

    const activeCount = Object.values(reminders).filter(Boolean).length;
    const slots = SLOT_ORDER.filter(s => groups[s]?.length > 0);
    const hasMeds = slots.length > 0;

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor={NAVY} />

            {/* ── Fixed header ── */}
            <View style={styles.header}>
                <View style={styles.blob} />
                <View style={styles.statusSpacer} />
                <Text style={styles.screenLabel}>REMINDERS</Text>
                <Text style={styles.screenTitle}>Today's Schedule</Text>
                <Text style={styles.dateText}>{today}</Text>

                {/* Summary chips */}
                <View style={styles.summaryRow}>
                    <View style={styles.summaryChip}>
                        <Text style={styles.summaryNum}>{activeCount}</Text>
                        <Text style={styles.summaryLabel}>Active</Text>
                    </View>
                    <View style={[styles.summaryChip, styles.summaryChipAlt]}>
                        <Text style={[styles.summaryNum, { color: SLATE }]}>
                            {Object.keys(reminders).length - activeCount}
                        </Text>
                        <Text style={[styles.summaryLabel, { color: SLATE }]}>Paused</Text>
                    </View>
                </View>
            </View>

            {/* ── Scrollable slots ── */}
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scroll}
            >
                {!hasMeds ? (
                    <View style={styles.empty}>
                        <Text style={styles.emptyIcon}>🔔</Text>
                        <Text style={styles.emptyTitle}>No reminders yet</Text>
                        <Text style={styles.emptySub}>Add medications from the Meds tab to see reminders here</Text>
                    </View>
                ) : (
                    slots.map(slot => (
                        <View key={slot} style={styles.slotBlock}>
                            {/* Slot header */}
                            <View style={styles.slotHeader}>
                                {/* <Text style={styles.slotIcon}>{SLOT_ICONS[slot] ?? '⏰'}</Text> */}
                                <View>
                                    <Text style={styles.slotName}>{slot}</Text>
                                    <Text style={styles.slotTime}>{SLOT_TIMES[slot] ?? ''}</Text>
                                </View>
                                {/* <View style={styles.slotCount}>
                                    <Text style={styles.slotCountText}>{groups[slot].length}</Text>
                                </View> */}
                            </View>

                            {/* Cards */}
                            {groups[slot].map(med => (
                                <ReminderCard
                                    key={med.id + slot}
                                    med={med}
                                    slot={slot}
                                    active={reminders[med.id] !== false}
                                    onToggle={val => handleToggle(med, val)}
                                />
                            ))}
                        </View>
                    ))
                )}
            </ScrollView>
        </View>
    );
};

export default RemindersScreen;

// ─── Styles ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: BG },

    header: {
        backgroundColor: NAVY,
        paddingHorizontal: 24,
        paddingBottom: 24,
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
    screenTitle: { fontSize: 22, fontWeight: '900', color: WHITE, marginBottom: 2 },
    dateText: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 16 },

    summaryRow: { flexDirection: 'row', gap: 10 },
    summaryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(0,201,167,0.18)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
    },
    summaryChipAlt: { backgroundColor: 'rgba(255,255,255,0.08)' },
    summaryNum: { fontSize: 16, fontWeight: '900', color: MINT },
    summaryLabel: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.65)' },

    scroll: { padding: 24, paddingBottom: 32 },

    slotBlock: { marginBottom: 24 },
    slotHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    slotIcon: { fontSize: 24 },
    slotName: { fontSize: 15, fontWeight: '800', color: NAVY },
    slotTime: { fontSize: 12, color: SLATE, fontWeight: '500' },
    slotCount: {
        marginLeft: 'auto',
        backgroundColor: MINT,
        width: 26, height: 26,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },
    slotCountText: { fontSize: 12, fontWeight: '800', color: WHITE },

    empty: { alignItems: 'center', paddingVertical: 60 },
    emptyIcon: { fontSize: 40, marginBottom: 12 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: NAVY, marginBottom: 6 },
    emptySub: { fontSize: 13, color: SLATE, textAlign: 'center', lineHeight: 20 },
});

