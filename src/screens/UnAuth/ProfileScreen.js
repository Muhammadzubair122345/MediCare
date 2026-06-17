import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Switch, Platform, StatusBar, Alert,
    Modal, TextInput, KeyboardAvoidingView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import toastUtils from '../../constants/toastUtil';

// ─── Design Tokens ───────────────────────────────────────────────
const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const BG = '#F2F5F9';
const WHITE = '#FFFFFF';
const RED = '#EF4444';
const BORDER = '#DDE6F0';

// ─── Mock user data ───────────────────────────────────────────────
const USER = {
    name: 'John Doe',
    email: 'john.doe@email.com',
    phone: '+92 300 1234567',
    dob: '15/01/1990',
    gender: 'Male',
    doctor: 'Dr. Ali Hassan',
    adherence: 82,
    streak: 7,
};

// ─── Avatar initials ──────────────────────────────────────────────
const getInitials = (name) =>
    name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

// ─── Stat pill ────────────────────────────────────────────────────
const StatPill = ({ icon, value, label, color }) => (
    <View style={pillStyles.wrap}>
        <View style={[pillStyles.iconWrap, { backgroundColor: color + '20' }]}>
            <Icon name={icon} size={18} color={color} />
        </View>
        <Text style={pillStyles.value}>{value}</Text>
        <Text style={pillStyles.label}>{label}</Text>
    </View>
);

const pillStyles = StyleSheet.create({
    wrap: { flex: 1, alignItems: 'center', paddingVertical: 14 },
    iconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
    value: { fontSize: 18, fontWeight: '900', color: "white", marginBottom: 2 },
    label: { fontSize: 10, fontWeight: '600', color: SLATE },
});

// ─── Settings row ─────────────────────────────────────────────────
const SettingsRow = ({ icon, iconColor = MINT, label, value, isToggle, toggleVal, onToggle, onPress, isLast, danger, static: isStatic }) => {
    const content = (
        <>
            <View style={[rowStyles.iconBox, { backgroundColor: iconColor + '18' }]}>
                <Icon name={icon} size={17} color={iconColor} />
            </View>
            <Text style={[rowStyles.label, danger && { color: RED }]}>{label}</Text>
            {value ? <Text style={rowStyles.value}>{value}</Text> : null}
            {!isStatic && (
                isToggle ? (
                    <Switch
                        value={toggleVal}
                        onValueChange={onToggle}
                        trackColor={{ false: BORDER, true: MINT }}
                        thumbColor={WHITE}
                        ios_backgroundColor={BORDER}
                    />
                ) : (
                    <Icon name="chevron-forward" size={16} color={SLATE} />
                )
            )}
        </>
    );

    if (isStatic) {
        return <View style={[rowStyles.row, isLast && rowStyles.rowLast]}>{content}</View>;
    }
    return (
        <TouchableOpacity
            style={[rowStyles.row, isLast && rowStyles.rowLast]}
            onPress={onPress}
            activeOpacity={isToggle ? 1 : 0.7}
        >
            {content}
        </TouchableOpacity>
    );
};

const rowStyles = StyleSheet.create({
    row: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingVertical: 14, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
    },
    rowLast: { borderBottomWidth: 0 },
    iconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    label: { flex: 1, fontSize: 14, fontWeight: '600', color: NAVY },
    value: { fontSize: 13, color: SLATE, marginRight: 6 },
});

// ─── Settings group card ──────────────────────────────────────────
const SettingsCard = ({ children }) => (
    <View style={cardStyles.card}>{children}</View>
);

const cardStyles = StyleSheet.create({
    card: {
        backgroundColor: WHITE, borderRadius: 18, marginBottom: 16,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05, shadowRadius: 6,
    },
});

// ─── Edit Modal ──────────────────────────────────────────────────
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

const EditModal = ({ visible, data, onSave, onClose }) => {
    const [form, setForm] = useState({ ...data });
    const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={modalStyles.overlay}>
                <View style={modalStyles.sheet}>
                    {/* Handle */}
                    <View style={modalStyles.handle} />
                    <Text style={modalStyles.title}>Edit Profile</Text>

                    <Text style={modalStyles.fieldLabel}>Full Name</Text>
                    <TextInput
                        style={modalStyles.input}
                        value={form.name}
                        onChangeText={v => set('name', v)}
                        placeholder="Full Name"
                        placeholderTextColor={SLATE}
                    />

                    <Text style={modalStyles.fieldLabel}>Email</Text>
                    <TextInput
                        style={[modalStyles.input, { backgroundColor: '#F7FAFC' }]}
                        value={form.email}
                        editable={false}
                        selectTextOnFocus={false}
                        placeholder="Email"
                        placeholderTextColor={SLATE}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <Text style={modalStyles.fieldLabel}>Phone</Text>
                    <TextInput
                        style={modalStyles.input}
                        value={form.phone}
                        onChangeText={v => set('phone', v)}
                        placeholder="Phone"
                        placeholderTextColor={SLATE}
                        keyboardType="phone-pad"
                    />

                    <Text style={modalStyles.fieldLabel}>Date of Birth</Text>
                    <TextInput
                        style={modalStyles.input}
                        value={form.dob}
                        onChangeText={v => {
                            const digits = v.replace(/\D/g, '').slice(0, 8);
                            let formatted = digits;
                            if (digits.length > 4) {
                                formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
                            } else if (digits.length > 2) {
                                formatted = digits.slice(0, 2) + '/' + digits.slice(2);
                            }
                            set('dob', formatted);
                        }}
                        placeholder="DD/MM/YYYY"
                        placeholderTextColor={SLATE}
                        keyboardType="numeric"
                        maxLength={10}
                    />

                    <Text style={modalStyles.fieldLabel}>Gender</Text>
                    <View style={modalStyles.genderRow}>
                        {GENDER_OPTIONS.map(g => (
                            <TouchableOpacity
                                key={g}
                                style={[modalStyles.genderChip, form.gender === g && modalStyles.genderChipActive]}
                                onPress={() => set('gender', g)}
                                activeOpacity={0.8}
                            >
                                <Text style={[modalStyles.genderText, form.gender === g && modalStyles.genderTextActive]}>{g}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={modalStyles.btnRow}>
                        <TouchableOpacity style={modalStyles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
                            <Text style={modalStyles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={modalStyles.saveBtn} onPress={() => onSave(form)} activeOpacity={0.8}>
                            <Text style={modalStyles.saveText}>Save</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const modalStyles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: {
        backgroundColor: WHITE, borderTopLeftRadius: 28, borderTopRightRadius: 28,
        padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 28,
    },
    handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: BORDER, alignSelf: 'center', marginBottom: 16 },
    title: { fontSize: 18, fontWeight: '900', color: NAVY, marginBottom: 20 },
    fieldLabel: { fontSize: 12, fontWeight: '700', color: SLATE, marginBottom: 6, marginTop: 12 },
    input: {
        borderWidth: 1.5, borderColor: BORDER, borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 11,
        fontSize: 14, color: NAVY,
    },
    genderRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
    genderChip: {
        flex: 1, paddingVertical: 10, borderRadius: 12,
        borderWidth: 1.5, borderColor: BORDER, alignItems: 'center',
    },
    genderChipActive: { borderColor: MINT, backgroundColor: MINT + '18' },
    genderText: { fontSize: 13, fontWeight: '600', color: SLATE },
    genderTextActive: { color: MINT },
    btnRow: { flexDirection: 'row', gap: 12, marginTop: 24 },
    cancelBtn: {
        flex: 1, paddingVertical: 14, borderRadius: 14,
        borderWidth: 1.5, borderColor: BORDER, alignItems: 'center',
    },
    cancelText: { fontSize: 14, fontWeight: '700', color: SLATE },
    saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: MINT, alignItems: 'center' },
    saveText: { fontSize: 14, fontWeight: '700', color: NAVY },
});

// ─── Main Screen ─────────────────────────────────────────────────
const ProfileScreen = ({ navigation }) => {
    const [notificationsOn, setNotificationsOn] = useState(true);
    const [biometricOn, setBiometricOn] = useState(false);
    const [editVisible, setEditVisible] = useState(false);
    const [profile, setProfile] = useState({ ...USER });
    const [medsCount, setMedsCount] = useState(0);

    useEffect(() => {
        const u = auth().currentUser;
        if (!u) return;
        const ref = firestore().collection('users').doc(u.uid);
        const unsub = ref.onSnapshot(doc => {
            if (!doc.exists) return;
            const data = doc.data();
            setProfile(prev => ({
                name: data.fullName || data.name || prev.name,
                email: data.email || prev.email,
                phone: data.phone || prev.phone,
                dob: data.dob || prev.dob,
                gender: data.gender || prev.gender,
                doctor: data.doctor || prev.doctor,
                adherence: data.adherence ?? prev.adherence,
                streak: data.streak ?? prev.streak,
            }));
        }, () => {
            // ignore errors
        });

        return () => unsub();
    }, []);

    // subscribe to medications to compute adherence and streak like HomeScreen
    useEffect(() => {
        const u = auth().currentUser;
        if (!u) return;
        const medsCol = firestore().collection('users').doc(u.uid).collection('medications');
        const unsub = medsCol.onSnapshot(snap => {
            try {
                const medsList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                const today = new Date();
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
                const adherence = totalScheduled > 0 ? Math.round((totalTaken / totalScheduled) * 100) : 0;
                setProfile(prev => ({ ...prev, adherence, streak: currentStreak }));
            } catch (e) {
                // ignore
            }
        }, () => { });

        return () => unsub();
    }, []);

    useEffect(() => {
        const u = auth().currentUser;
        if (!u) return;
        const medsRef = firestore().collection('users').doc(u.uid).collection('medications');
        const unsub = medsRef.onSnapshot(snap => {
            try {
                setMedsCount(snap.size || 0);
            } catch (e) { setMedsCount(0); }
        }, () => setMedsCount(0));

        return () => unsub();
    }, []);

    const handleSave = async (updated) => {
        try {
            const u = auth().currentUser;
            if (u) {
                const ref = firestore().collection('users').doc(u.uid);
                await ref.set({
                    fullName: updated.name,
                    phone: updated.phone,
                    dob: updated.dob,
                    gender: updated.gender,
                }, { merge: true });
                toastUtils.showSuccess('Saved', 'Profile updated');
            }
            setProfile(updated);
            setEditVisible(false);
        } catch (e) {
            toastUtils.showError('Error', 'Could not save profile');
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout', style: 'destructive',
                    onPress: async () => {
                        try {
                            // sign out from Firebase
                            await auth().signOut();
                        } catch (e) {
                            // ignore sign-out error but continue clearing local data
                        }
                        try {
                            await AsyncStorage.clear();
                        } catch (e) { /* ignore */ }
                        toastUtils.showSuccess('Signed out', 'You have been logged out');
                        navigation?.reset({ index: 0, routes: [{ name: 'Login' }] });
                    },
                },
            ]
        );
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor={NAVY} />

            {/* ── Header ── */}
            <View style={styles.header}>
                <View style={styles.blob} />
                <View style={styles.statusSpacer} />

                {/* Avatar */}
                <View style={styles.avatarRow}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{getInitials(profile.name)}</Text>
                    </View>
                    <View style={styles.userInfo}>
                        <Text style={styles.userName}>{profile.name}</Text>
                        <Text style={styles.userEmail}>{profile.email}</Text>
                    </View>
                    <TouchableOpacity style={styles.editBtn} activeOpacity={0.8} onPress={() => setEditVisible(true)}>
                        <Icon name="pencil" size={16} color={NAVY} />
                    </TouchableOpacity>
                </View>

                {/* Stats strip */}
                <View style={styles.statsStrip}>
                    <StatPill icon="checkmark-circle" value={`${profile.adherence}%`} label="Adherence" color={MINT} />
                    <View style={styles.statDivider} />
                    <StatPill icon="flame" value={profile.streak} label="Day Streak" color="#F59E0B" />
                    <View style={styles.statDivider} />
                    <StatPill icon="medkit" value={`${medsCount}`} label="Medicines" color="#3B82F6" />
                </View>
            </View>

            <EditModal
                visible={editVisible}
                data={profile}
                onSave={handleSave}
                onClose={() => setEditVisible(false)}
            />

            {/* ── Scrollable settings ── */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

                {/* Personal info */}
                <Text style={styles.sectionTitle}>Personal Information</Text>
                <SettingsCard>
                    <SettingsRow icon="person" label="Full Name" value={profile.name} static />
                    <SettingsRow icon="call" label="Phone" value={profile.phone} static />
                    <SettingsRow icon="calendar" label="Date of Birth" value={profile.dob} static />
                    <SettingsRow icon="male-female" label="Gender" value={profile.gender} static isLast />
                </SettingsCard>

                {/* Logout */}
                <SettingsCard>
                    <SettingsRow
                        icon="log-out" iconColor={RED}
                        label="Logout" danger
                        onPress={handleLogout} isLast
                    />
                </SettingsCard>

                {/* <Text style={styles.version}>MediCare v0.0.1</Text> */}
            </ScrollView>
        </View>
    );
};

export default ProfileScreen;

// ─── Styles ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: BG },

    header: {
        backgroundColor: NAVY,
        paddingHorizontal: 24,
        paddingBottom: 0,
        overflow: 'hidden',
    },
    blob: {
        position: 'absolute',
        width: 200, height: 200, borderRadius: 100,
        backgroundColor: MINT, opacity: 0.10,
        top: -60, right: -40,
    },
    statusSpacer: { height: Platform.OS === 'android' ? 48 : 52 },

    avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
    avatar: {
        width: 60, height: 60, borderRadius: 30,
        backgroundColor: MINT,
        alignItems: 'center', justifyContent: 'center',
    },
    avatarText: { fontSize: 22, fontWeight: '900', color: NAVY },
    userInfo: { flex: 1 },
    userName: { fontSize: 18, fontWeight: '800', color: WHITE, marginBottom: 2 },
    userEmail: { fontSize: 13, color: 'rgba(255,255,255,0.5)' },
    editBtn: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: MINT,
        alignItems: 'center', justifyContent: 'center',
    },

    statsStrip: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.07)',
        borderRadius: 20,
        marginBottom: 20,
        overflow: 'hidden',
    },
    statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 12 },

    scroll: { padding: 20, paddingBottom: 40 },

    sectionTitle: {
        fontSize: 12, fontWeight: '800', color: SLATE,
        letterSpacing: 0.8, textTransform: 'uppercase',
        marginBottom: 8, marginTop: 4, paddingLeft: 4,
    },

    version: { textAlign: 'center', fontSize: 12, color: SLATE, marginTop: 8 },
});
