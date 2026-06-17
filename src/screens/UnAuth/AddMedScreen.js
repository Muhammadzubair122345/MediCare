import React, { useState } from 'react';
import TimePickerModal from '../../components/TimePickerModal';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { ActivityIndicator } from 'react-native';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    TextInput, Platform, StatusBar, Alert,
} from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore, collection, doc, setDoc, serverTimestamp } from '@react-native-firebase/firestore';

// ─── Design Tokens ──────────────────────────────────────────────
const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const BG = '#F2F5F9';
const WHITE = '#FFFFFF';
const BORDER = '#DDE6F0';
const RED = '#FF5252';



// ─── Options ────────────────────────────────────────────────────
const FORMS = ['Tablet', 'Capsule', 'Syrup'];
const TIME_SLOTS = ['Morning', 'Afternoon', 'Evening', 'Night'];
const COLORS = [
    '#00C9A7', '#3B82F6', '#FF9F43',
    '#8B5CF6', '#FF5252', '#EC4899', '#10B981',
];

// ─── Helper: small pill selector ────────────────────────────────
const PillSelect = ({ options, value, onChange }) => (
    <View style={ps.row}>
        {options.map(opt => (
            <TouchableOpacity
                key={opt}
                style={[ps.pill, value === opt && ps.pillActive]}
                onPress={() => onChange(opt)}
                activeOpacity={0.8}
            >
                <Text style={[ps.label, value === opt && ps.labelActive]}>{opt}</Text>
            </TouchableOpacity>
        ))}
    </View>
);
const ps = StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50, backgroundColor: WHITE, borderWidth: 1.5, borderColor: BORDER },
    pillActive: { backgroundColor: MINT, borderColor: MINT },
    label: { fontSize: 13, fontWeight: '600', color: SLATE },
    labelActive: { color: WHITE },
});

// ─── Helper: multi-select chips ─────────────────────────────────
const MultiChips = ({ options, selected, onChange }) => {
    const toggle = (opt) => {
        if (selected.includes(opt)) onChange(selected.filter(s => s !== opt));
        else onChange([...selected, opt]);
    };
    return (
        <View style={ps.row}>
            {options.map(opt => (
                <TouchableOpacity
                    key={opt}
                    style={[ps.pill, selected.includes(opt) && ps.pillActive]}
                    onPress={() => toggle(opt)}
                    activeOpacity={0.8}
                >
                    <Text style={[ps.label, selected.includes(opt) && ps.labelActive]}>{opt}</Text>
                </TouchableOpacity>
            ))}
        </View>
    );
};

// ─── Main Screen ────────────────────────────────────────────────
const AddMedScreen = ({ navigation, route }) => {
    const existing = route?.params?.med ?? null;

    const [name, setName] = useState(existing?.name ?? '');
    const [dose, setDose] = useState(existing?.dose ?? '');
    const [form, setForm] = useState(existing?.form ?? 'Tablet');
    const [times, setTimes] = useState(existing?.times ?? []);
    const [customTime, setCustomTime] = useState(existing?.customTime ?? '');
    const [showTimeModal, setShowTimeModal] = useState(false);
    const [doctorTime, setDoctorTime] = useState(existing?.doctorTime ?? '');
    const [showDoctorTimeModal, setShowDoctorTimeModal] = useState(false);
    const [qty, setQty] = useState(existing?.totalQty ? String(existing.totalQty) : '');
    const [doctor, setDoctor] = useState(existing?.doctor ?? '');
    const [hospitalName, setHospitalName] = useState(existing?.hospitalName ?? '');
    const [color, setColor] = useState(existing?.color ?? COLORS[0]);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const validate = () => {
        const e = {};
        if (!name.trim()) e.name = 'Medicine name is required';
        if (!dose.trim()) e.dose = 'Dosage is required';
        // Custom time validation
        if (times.length === 0 && !customTime.trim()) {
            e.times = 'Select a time slot or enter a custom time';
        } else if (customTime.trim()) {
            // 12-hour format: 01:23 AM/PM or 1:23 AM/PM
            const timeRegex = /^(0?[1-9]|1[0-2]):[0-5][0-9] ?([AaPp][Mm])$/;
            if (!timeRegex.test(customTime.trim())) {
                e.customTime = 'Time must be in 12-hour format (e.g. 07:30 AM)';
            }
        }
        if (!qty.trim() || isNaN(Number(qty)) || Number(qty) <= 0)
            e.qty = 'Enter a valid quantity';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSave = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            const auth = getAuth();
            const firestore = getFirestore();
            const user = auth.currentUser;
            if (!user) {
                setLoading(false);
                Alert.alert('Error', 'User not authenticated.');
                return;
            }
            const qty_num = Number(qty);
            const newMed = {
                id: existing?.id ?? Date.now().toString(),
                name: name.trim(),
                dose: dose.trim(),
                form,
                times,
                customTime: customTime.trim(),
                doctorTime: doctorTime.trim(),
                hospitalName: hospitalName.trim(),
                totalQty: qty_num,
                tabletsLeft: existing ? existing.tabletsLeft : qty_num,
                doctor: doctor.trim(),
                color,
                status: existing?.status ?? 'Active',
                createdAt: serverTimestamp(),
            };

            const userMedsRef = collection(firestore, 'users', user.uid, 'medications');
            const medDoc = doc(userMedsRef, newMed.id);
            await setDoc(medDoc, newMed);
            setLoading(false);
            navigation.goBack();
        } catch (err) {
            setLoading(false);
            console.log('Firestore error:', err);
            Alert.alert('Error', 'Could not save medication. Please try again.');
        }
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor={NAVY} />

            {/* ── Header ── */}
            <View style={styles.header}>
                <View style={styles.statusSpacer} />
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.8}>
                        <Text style={styles.backIcon}>←</Text>
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{existing ? 'Edit Medication' : 'Add Medication'}</Text>
                    <View style={{ width: 40 }} />
                </View>
            </View>

            {/* ── Form ── */}
            <KeyboardAwareScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.form}
                keyboardShouldPersistTaps="handled"
                enableOnAndroid={true}
            >
                {/* Name */}
                <Field label="Medicine Name *" error={errors.name}>
                    <TextInput
                        style={[styles.input, errors.name && styles.inputError]}
                        placeholder="e.g. Metformin"
                        placeholderTextColor="#8A9BAE"
                        value={name}
                        onChangeText={setName}
                    />
                </Field>

                {/* Dose */}
                <Field label="Dosage *" error={errors.dose}>
                    <TextInput
                        style={[styles.input, errors.dose && styles.inputError]}
                        placeholder="e.g. 500 mg"
                        placeholderTextColor="#8A9BAE"
                        value={dose}
                        onChangeText={setDose}
                    />
                </Field>

                {/* Form */}
                <Field label="Form">
                    <PillSelect options={FORMS} value={form} onChange={setForm} />
                </Field>

                {/* Time slots */}
                <Field label="Reminder Times *" error={errors.times}>
                    <MultiChips options={TIME_SLOTS} selected={times} onChange={setTimes} />
                </Field>
                {/* Custom time */}
                <Field label="Custom Time (e.g. 07:30 AM)" error={errors.customTime}>
                    <TouchableOpacity
                        style={[styles.input, { justifyContent: 'center' }, (errors.customTime) && styles.inputError]}
                        activeOpacity={0.8}
                        onPress={() => setShowTimeModal(true)}
                    >
                        <Text style={{ color: customTime ? NAVY : '#8A9BAE', fontSize: 15 }}>
                            {customTime ? customTime : 'Select time'}
                        </Text>
                    </TouchableOpacity>
                    <TimePickerModal
                        visible={showTimeModal}
                        onClose={() => setShowTimeModal(false)}
                        onSelect={setCustomTime}
                        initial={customTime ? {
                            hour: Number(customTime.split(':')[0]),
                            minute: Number(customTime.split(':')[1]),
                            ampm: customTime.slice(-2).toUpperCase()
                        } : undefined}
                    />
                </Field>

                {/* Total qty */}
                <Field label="Total Quantity *" error={errors.qty}>
                    <TextInput
                        style={[styles.input, errors.qty && styles.inputError]}
                        placeholder="e.g. 30"
                        placeholderTextColor="#8A9BAE"
                        keyboardType="numeric"
                        value={qty}
                        onChangeText={setQty}
                    />
                </Field>

                {/* Doctor */}
                <Field label="Prescribed By (optional)">
                    <TextInput
                        style={styles.input}
                        placeholder="Doctor's name"
                        placeholderTextColor="#8A9BAE"
                        value={doctor}
                        onChangeText={setDoctor}
                    />
                </Field>

                {/* Hospital Name */}
                <Field label="Hospital Name (optional)">
                    <TextInput
                        style={styles.input}
                        placeholder="Hospital or Clinic"
                        placeholderTextColor="#8A9BAE"
                        value={hospitalName}
                        onChangeText={setHospitalName}
                    />
                </Field>

                {/* Doctor Time (appointment) */}
                <Field label="Doctor Time (optional)">
                    <TouchableOpacity
                        style={[styles.input, { justifyContent: 'center' }]}
                        activeOpacity={0.8}
                        onPress={() => setShowDoctorTimeModal(true)}
                    >
                        <Text style={{ color: doctorTime ? NAVY : '#8A9BAE', fontSize: 15 }}>
                            {doctorTime ? doctorTime : 'Select appointment time'}
                        </Text>
                    </TouchableOpacity>
                    <TimePickerModal
                        visible={showDoctorTimeModal}
                        onClose={() => setShowDoctorTimeModal(false)}
                        onSelect={setDoctorTime}
                        initial={doctorTime ? {
                            hour: Number(doctorTime.split(':')[0]),
                            minute: Number(doctorTime.split(':')[1]),
                            ampm: doctorTime.slice(-2).toUpperCase()
                        } : undefined}
                    />
                </Field>

                {/* Color picker */}
                <Field label="Color Label">
                    <View style={colorStyles.row}>
                        {COLORS.map(c => (
                            <TouchableOpacity
                                key={c}
                                style={[colorStyles.dot, { backgroundColor: c }, color === c && colorStyles.dotActive]}
                                onPress={() => setColor(c)}
                                activeOpacity={0.8}
                            />
                        ))}
                    </View>
                </Field>

                {/* Save button */}
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85} disabled={loading}>
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.saveBtnText}>{existing ? 'Save Changes' : 'Add Medication'}</Text>
                    )}
                </TouchableOpacity>
            </KeyboardAwareScrollView>
        </View>
    );
};

// ─── Field wrapper ───────────────────────────────────────────────
const Field = ({ label, error, children }) => (
    <View style={styles.field}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {children}
        {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
);

export default AddMedScreen;

// ─── Styles ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: BG },

    header: { backgroundColor: NAVY, paddingHorizontal: 24, paddingBottom: 20 },
    statusSpacer: { height: Platform.OS === 'android' ? 48 : 52 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    backIcon: { fontSize: 24, color: WHITE, fontWeight: '600' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: WHITE },

    form: { padding: 24, paddingBottom: 50 },

    field: { marginBottom: 22 },
    fieldLabel: { fontSize: 13, fontWeight: '700', color: NAVY, marginBottom: 10 },
    fieldError: { fontSize: 12, color: RED, marginTop: 6 },

    input: {
        backgroundColor: WHITE,
        borderWidth: 1.5,
        borderColor: BORDER,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 13,
        fontSize: 15,
        color: NAVY,
        fontWeight: '500',
    },
    inputError: { borderColor: RED },

    saveBtn: {
        backgroundColor: MINT,
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    saveBtnText: { fontSize: 16, fontWeight: '800', color: WHITE },
});

const colorStyles = StyleSheet.create({
    row: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
    dot: {
        width: 34, height: 34,
        borderRadius: 17,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    dotActive: { borderColor: NAVY, transform: [{ scale: 1.2 }] },
});
