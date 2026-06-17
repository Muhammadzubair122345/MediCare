import React, { useState, useEffect } from 'react';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Platform,
    StatusBar,
} from 'react-native';

import StatsCard from '../../components/StatsCard';
import MissedBanner from '../../components/MissedBanner';
import SlotTab from '../../components/SlotTab';
import MedCard from '../../components/MedCard';
import EmptySlot from '../../components/EmptySlot';
import reminderScheduler from '../../utils/reminderScheduler';
import toastUtils from '../../constants/toastUtil';

// ─── Design Tokens ─────────────────────────────────────────────
const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const BG = '#F2F5F9';
const WHITE = '#FFFFFF';

// ─── User state ────────────────────────────────────────────────
const SLOTS = ['Morning', 'Afternoon', 'Evening', 'Night'];
// default slot times used to determine missed doses
const SLOT_TIMES = { Morning: '8:00 AM', Afternoon: '1:00 PM', Evening: '6:00 PM', Night: '10:00 PM' };



const MISSED_MED = 'Aspirin 75 mg'; // TODO: derive from Firestore

// ═══════════════════════════════════════════════════════════════
//  MAIN SCREEN
// ═══════════════════════════════════════════════════════════════
const HomeScreen = () => {
    const [activeSlot, setActiveSlot] = useState('Morning');
    const [allMeds, setAllMeds] = useState([]);
    const [userName, setUserName] = useState('');
    const [dismissedMissed, setDismissedMissed] = useState([]);
    // Subscribe to medications collection in Firestore (realtime)
    const [adherence, setAdherence] = useState(0);
    const [streak, setStreak] = useState(0);
    useEffect(() => {
        const user = auth().currentUser;
        if (!user) return;
        const medsCol = firestore()
            .collection('users')
            .doc(user.uid)
            .collection('medications');

        const unsubscribe = medsCol.onSnapshot(async snapshot => {
            try {
                const today = new Date();
                const todayStr = today.toISOString().slice(0, 10); // YYYY-MM-DD
                const medsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                // Reset 'taken' if lastTakenDate is not today
                const batch = firestore().batch();
                let needsUpdate = false;
                medsList.forEach(med => {
                    if (med.taken && med.lastTakenDate !== todayStr) {
                        const medRef = medsCol.doc(med.id);
                        batch.update(medRef, { taken: false });
                        med.taken = false;
                        needsUpdate = true;
                    }
                });
                // Determine missed doses: if scheduled time for today already passed and not taken
                const now = new Date();
                medsList.forEach(med => {
                    // compile today's scheduled times
                    const timesList = [];
                    if (med.customTime) timesList.push(med.customTime);
                    if (med.times && Array.isArray(med.times)) timesList.push(...med.times);

                    // if med not taken today, check if any scheduled time passed
                    if (!med.taken) {
                        for (const t of timesList) {
                            let ts = t;
                            if (SLOT_TIMES[ts]) ts = SLOT_TIMES[ts];
                            const parsed = (function (timeStr) {
                                if (!timeStr) return null;
                                const re = /^(\d{1,2}):?(\d{2})?\s*(AM|PM|am|pm)?$/;
                                const m = String(timeStr).trim().match(re);
                                if (!m) return null;
                                let hour = parseInt(m[1], 10);
                                const minute = m[2] ? parseInt(m[2], 10) : 0;
                                const ampm = m[3];
                                if (ampm) {
                                    const up = ampm.toUpperCase();
                                    if (up === 'PM' && hour !== 12) hour += 12;
                                    if (up === 'AM' && hour === 12) hour = 0;
                                }
                                const d = new Date();
                                d.setHours(hour, minute, 0, 0);
                                return d;
                            })(ts);
                            if (!parsed) continue;
                            // if scheduled time already passed today and med wasn't taken today
                            if (parsed <= now && med.lastTakenDate !== todayStr && med.status !== 'Missed') {
                                const medRef = medsCol.doc(med.id);
                                batch.update(medRef, { status: 'Missed' });
                                med.status = 'Missed';
                                needsUpdate = true;
                                break; // mark once per med
                            }
                        }
                    }
                });

                if (needsUpdate) await batch.commit();
                setAllMeds(medsList);
                // schedule in-app reminders for current meds
                try {
                    reminderScheduler.clearAll();
                    reminderScheduler.scheduleAll(medsList);
                } catch (e) { /* ignore scheduling errors */ }

                // Calculate adherence and streak
                let totalScheduled = 0;
                let totalTaken = 0;
                let currentStreak = 0;
                let streakBroken = false;
                for (let i = 0; i < 7; i++) {
                    const d = new Date();
                    d.setDate(today.getDate() - i);
                    const dStr = d.toISOString().slice(0, 10);
                    let allTaken = true;
                    let anyScheduled = false;
                    medsList.forEach(med => {
                        totalScheduled++;
                        if (med.lastTakenDate === dStr) {
                            totalTaken++;
                        } else {
                            allTaken = false;
                        }
                        anyScheduled = true;
                    });
                    if (anyScheduled && allTaken && !streakBroken) {
                        currentStreak++;
                    } else {
                        streakBroken = true;
                    }
                }
                setAdherence(totalScheduled > 0 ? Math.round((totalTaken / totalScheduled) * 100) : 0);
                setStreak(currentStreak);
            } catch (err) {
                setAllMeds([]);
                setAdherence(0);
                setStreak(0);
            }
        });

        return () => unsubscribe();
    }, []);
    useEffect(() => {
        const fetchUser = async () => {
            const user = auth().currentUser;
            if (user) {
                const doc = await firestore().collection('users').doc(user.uid).get();
                if (doc.exists) {
                    const data = doc.data();
                    setUserName(data.fullName || 'User');
                } else {
                    setUserName('User');
                }
            } else {
                setUserName('User');
            }
        };
        fetchUser();
    }, []);

    // Mark a medicine as taken and persist to Firestore, set lastTakenDate
    const handleTake = async (id) => {
        try {
            const user = auth().currentUser;
            if (!user) return;
            const med = allMeds.find(m => m.id === id);
            if (!med) return;
            // Decrement tabletsLeft if > 0
            const newTabletsLeft = med.tabletsLeft > 0 ? med.tabletsLeft - 1 : 0;
            const now = new Date();
            const today = now.toISOString().slice(0, 10); // YYYY-MM-DD
            // determine time string for history: prefer customTime -> first scheduled time -> current time
            const timeStr = med.customTime || (med.times && med.times.length > 0 ? med.times[0] : now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
            const updatedMed = { ...med, taken: true, tabletsLeft: newTabletsLeft, lastTakenDate: today };
            // Update Firestore
            await firestore()
                .collection('users')
                .doc(user.uid)
                .collection('medications')
                .doc(id)
                .update({ taken: true, tabletsLeft: newTabletsLeft, lastTakenDate: today });
            // add dose log entry for history (keep existing doseLogs for compatibility)
            try {
                await firestore()
                    .collection('users')
                    .doc(user.uid)
                    .collection('doseLogs')
                    .add({
                        medId: med.id,
                        medName: med.name,
                        medColor: med.color,
                        date: today,
                        time: timeStr,
                        status: 'taken',
                    });
            } catch (e) {
                // ignore logging errors
            }
            // also write to a dedicated `doseHistory` collection used by HistoryScreen
            try {
                await firestore()
                    .collection('users')
                    .doc(user.uid)
                    .collection('doseHistory')
                    .add({
                        medId: med.id,
                        medName: med.name,
                        medColor: med.color,
                        date: today,
                        time: timeStr,
                        status: 'taken',
                    });
            } catch (e) {
                // ignore history write errors
            }
            // Update local state
            setAllMeds(prev => prev.map(m =>
                m.id === id ? updatedMed : m
            ));
        } catch (err) {
            // Optionally show error
        }
    };

    // Log missed meds as 'late' and create doseLogs entries
    const handleLogLate = async (missedArray) => {
        try {
            const user = auth().currentUser;
            if (!user || !Array.isArray(missedArray) || missedArray.length === 0) return;
            const medsRef = firestore().collection('users').doc(user.uid).collection('medications');
            const logsRef = firestore().collection('users').doc(user.uid).collection('doseLogs');

            const batch = firestore().batch();
            const today = new Date();
            const todayStr = today.toISOString().slice(0, 10);

            // update meds status to 'Late'
            missedArray.forEach(med => {
                const medRef = medsRef.doc(med.id);
                batch.update(medRef, { status: 'Late' });
            });
            await batch.commit();

            // optimistic local update so UI updates immediately and dismiss banner
            const ids = missedArray.map(m => m.id);
            setAllMeds(prev => prev.map(m => ids.includes(m.id) ? { ...m, status: 'Late' } : m));
            setDismissedMissed(prev => Array.from(new Set([...prev, ...ids])));

            toastUtils.showSuccess('Logged', 'Missed doses marked as late');

            // create doseLogs entries
            for (const med of missedArray) {
                const now = new Date();
                const timeStr = med.customTime || (med.times && med.times.length > 0 ? med.times[0] : now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
                try {
                    await logsRef.add({
                        medId: med.id,
                        medName: med.name,
                        medColor: med.color,
                        date: todayStr,
                        time: timeStr,
                        status: 'late',
                    });
                } catch (e) { /* ignore individual log errors */ }
                try {
                    await firestore()
                        .collection('users')
                        .doc(user.uid)
                        .collection('doseHistory')
                        .add({
                            medId: med.id,
                            medName: med.name,
                            medColor: med.color,
                            date: todayStr,
                            time: timeStr,
                            status: 'late',
                        });
                } catch (e) { /* ignore individual history errors */ }
            }
        } catch (e) {
            toastUtils.showError('Error', 'Could not log late doses');
        }
    };

    // Filter meds for the active slot
    const currentMeds = allMeds.filter(med => med.times && med.times.includes(activeSlot));
    const pendingCount = (slot) => allMeds.filter(med => med.times && med.times.includes(slot) && !med.taken).length;

    // Find missed doses for the active slot from Firebase data
    // A missed dose is any med with status 'Missed' and scheduled for the active slot
    const missedMeds = allMeds.filter(med =>
        med.status === 'Missed' &&
        med.times && Array.isArray(med.times) && med.times.includes(activeSlot) &&
        !dismissedMissed.includes(med.id)
    );

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor={NAVY} />

            {/* ── FIXED HEADER ── */}
            <View style={styles.header}>
                <View style={styles.blob} />
                <View style={styles.statusSpacer} />

                <View style={styles.greetRow}>
                    <View>
                        <Text style={styles.greeting}>👋 Hello,</Text>
                        <Text style={styles.userName}>{userName}</Text>
                    </View>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {userName.split(' ').map(n => n[0]).join('')}
                        </Text>
                    </View>
                </View>

                <StatsCard
                    percent={adherence}
                    takenCount={adherence}
                    totalCount={100}
                    streak={streak}
                />
            </View>

            {/* ── FIXED SLOT TABS ── */}
            <View style={styles.tabsWrapper}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabsContent}
                >
                    {SLOTS.map(slot => (
                        <SlotTab
                            key={slot}
                            label={slot}
                            isActive={activeSlot === slot}
                            pending={pendingCount(slot)}
                            onPress={() => setActiveSlot(slot)}
                        />
                    ))}
                </ScrollView>
            </View>

            {/* ── SCROLLABLE CARDS ONLY ── */}
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scroll}
            >
                {missedMeds.length > 0 && <MissedBanner medicine={missedMeds.map(m => m.name + ' ' + (m.dose || '')).join(', ')} onLogLate={() => handleLogLate(missedMeds)} />}

                <Text style={styles.sectionTitle}>
                    {activeSlot} Medications{' '}
                    <Text style={styles.sectionCount}>({currentMeds.length})</Text>
                </Text>

                {currentMeds.length === 0 ? (
                    <View style={{ alignItems: 'center', marginTop: 32 }}>
                        <Text style={{ fontSize: 38, marginBottom: 8 }}>💊</Text>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: NAVY }}>No medications found</Text>
                        <Text style={{ fontSize: 14, color: SLATE, marginTop: 4 }}>No medicines for this slot</Text>
                    </View>
                ) : (
                    currentMeds.map(item => (
                        <MedCard key={item.id} item={item} onTake={handleTake} />
                    ))
                )}
            </ScrollView>

        </View>
    );
};

export default HomeScreen;


// ═══════════════════════════════════════════════════════════════
//  MAIN STYLESHEET
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({

    root: { flex: 1, backgroundColor: BG },
    scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 24 },

    // ── Header ──────────────────────────────────────────────────
    header: {
        backgroundColor: NAVY,
        paddingHorizontal: 24,
        paddingBottom: 28,
        overflow: 'hidden',
    },
    statusSpacer: {
        height: Platform.OS === 'android' ? 88 : 52,
    },
    blob: {
        position: 'absolute',
        width: 240, height: 240, borderRadius: 120,
        backgroundColor: MINT,
        opacity: 0.10,
        top: -80, right: -50,
    },
    greetRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 22,
    },
    greeting: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.55)',
        fontWeight: '500',
        marginBottom: 4,
    },
    userName: { fontSize: 22, fontWeight: '800', color: WHITE },
    avatar: {
        width: 46, height: 46, borderRadius: 23,
        backgroundColor: MINT,
        alignItems: 'center', justifyContent: 'center',
    },
    avatarText: { fontSize: 15, fontWeight: '800', color: WHITE },
    statsRow: {
        // removed — replaced by StatsCard
    },

    // ── Tabs ─────────────────────────────────────────────────────
    tabsWrapper: {
        paddingTop: 20,
        paddingBottom: 4,
        backgroundColor: BG,
    },
    tabsContent: { paddingHorizontal: 24 },

    // ── Body ──────────────────────────────────────────────────────
    // (padding moved to scroll contentContainerStyle)
    sectionTitle: {
        fontSize: 16, fontWeight: '700', color: NAVY, marginBottom: 14,
    },
    sectionCount: {
        fontSize: 13, fontWeight: '500', color: SLATE,
    },
});
