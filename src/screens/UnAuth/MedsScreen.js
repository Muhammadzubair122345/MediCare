import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Platform,
    StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MedListCard from '../../components/MedListCard';
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore, collection, getDocs, doc, deleteDoc } from '@react-native-firebase/firestore';
import { Alert } from 'react-native';
import toastUtils from '../../constants/toastUtil';

// ─── Design Tokens ──────────────────────────────────────────────
const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const BG = '#F2F5F9';
const WHITE = '#FFFFFF';
const BORDER = '#DDE6F0';



const FILTERS = ['All', 'Active', 'Refill', 'Completed'];

// ─── Screen ─────────────────────────────────────────────────────
const MedsScreen = ({ navigation }) => {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('All');
    const [meds, setMeds] = useState([]);

    // Load from Firestore every time this tab is focused
    useFocusEffect(
        useCallback(() => {
            const fetchMeds = async () => {
                try {
                    const auth = getAuth();
                    const firestore = getFirestore();
                    const user = auth.currentUser;
                    if (!user) return;
                    const medsCol = collection(firestore, 'users', user.uid, 'medications');
                    const snapshot = await getDocs(medsCol);
                    const medsList = snapshot.docs.map(doc => doc.data());
                    setMeds(medsList);
                } catch (err) {
                    setMeds([]);
                }
            };
            fetchMeds();
        }, [])
    );


    // Delete medication from Firestore with confirmation and toast
    const handleDelete = (id) => {
        Alert.alert(
            'Delete Medication',
            'Are you sure you want to delete this medication?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete', style: 'destructive', onPress: async () => {
                        try {
                            const auth = getAuth();
                            const firestore = getFirestore();
                            const user = auth.currentUser;
                            if (!user) return;
                            const medDoc = doc(firestore, 'users', user.uid, 'medications', id);
                            await deleteDoc(medDoc);
                            setMeds(meds.filter(m => m.id !== id));
                            toastUtils.showSuccess('Deleted', 'Medication deleted successfully');
                        } catch (err) {
                            toastUtils.showError('Delete failed', 'Could not delete medication.');
                        }
                    }
                }
            ]
        );
    };

    const handleEdit = (med) => navigation.navigate('AddMed', { med });

    // Update status in Firebase if needed
    React.useEffect(() => {
        const updateStatuses = async () => {
            const auth = getAuth();
            const firestore = getFirestore();
            const user = auth.currentUser;
            if (!user) return;
            for (const med of meds) {
                let newStatus = med.status;
                if (med.tabletsLeft === 0 && med.status !== 'Completed') {
                    newStatus = 'Completed';
                } else if (med.tabletsLeft === 1 && med.status !== 'Refill') {
                    newStatus = 'Refill';
                } else if (med.tabletsLeft > 1 && med.status !== 'Active') {
                    newStatus = 'Active';
                }
                if (newStatus !== med.status) {
                    try {
                        const medDoc = doc(firestore, 'users', user.uid, 'medications', med.id);
                        await medDoc.update({ status: newStatus });
                    } catch (err) { }
                }
            }
        };
        if (meds.length > 0) updateStatuses();
    }, [meds]);

    const filtered = meds.filter(m => {
        let matchFilter = false;
        if (filter === 'All') matchFilter = true;
        else if (filter === 'Refill') matchFilter = m.tabletsLeft === 1;
        else if (filter === 'Completed') matchFilter = m.tabletsLeft === 0;
        else matchFilter = m.status === filter;
        const matchSearch = m.name.toLowerCase().includes(search.toLowerCase());
        return matchFilter && matchSearch;
    });

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor={NAVY} />

            {/* ── Fixed Header ── */}
            <View style={styles.header}>
                <View style={styles.blob} />
                <View style={styles.statusSpacer} />
                <View style={styles.titleRow}>
                    <View>
                        <Text style={styles.screenLabel}>MY MEDICATIONS</Text>
                        <Text style={styles.screenTitle}>{meds.length} medicines</Text>
                    </View>
                    <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddMed')} activeOpacity={0.85}>
                        <Text style={styles.addBtnText}>+ Add</Text>
                    </TouchableOpacity>
                </View>

                {/* Search */}
                <View style={styles.searchBox}>
                    <Text style={styles.searchIcon}>🔍</Text>
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search medications..."
                        placeholderTextColor="#8A9BAE"
                        value={search}
                        onChangeText={setSearch}
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch('')}>
                            <Text style={styles.clearIcon}>✕</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* ── Fixed Filter Chips ── */}
            <View style={styles.filtersWrapper}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filtersContent}
                >
                    {FILTERS.map(f => (
                        <TouchableOpacity
                            key={f}
                            style={[styles.chip, filter === f && styles.chipActive]}
                            onPress={() => setFilter(f)}
                            activeOpacity={0.75}
                        >
                            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>
                                {f}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* ── Scrollable Cards ── */}
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.list}
            >
                {filtered.length === 0 ? (
                    <View style={styles.empty}>
                        <Text style={styles.emptyIcon}>💊</Text>
                        <Text style={styles.emptyTitle}>No medications found</Text>
                        <Text style={styles.emptySub}>Try a different filter or add a new medication</Text>
                    </View>
                ) : (
                    filtered.map(item => (
                        <MedListCard
                            key={item.id}
                            item={item}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                        />
                    ))
                )}
            </ScrollView>
        </View>
    );
};

export default MedsScreen;

// ─── Styles ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: BG },

    // Header
    header: {
        backgroundColor: NAVY,
        paddingHorizontal: 24,
        paddingBottom: 24,
        overflow: 'hidden',
    },
    blob: {
        position: 'absolute',
        width: 200, height: 200, borderRadius: 100,
        backgroundColor: MINT,
        opacity: 0.10,
        top: -60, right: -40,
    },
    statusSpacer: { height: Platform.OS === 'android' ? 48 : 52 },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 18,
    },
    screenLabel: {
        fontSize: 11, fontWeight: '700',
        color: 'rgba(255,255,255,0.45)',
        letterSpacing: 1.2, marginBottom: 4,
    },
    screenTitle: { fontSize: 22, fontWeight: '900', color: WHITE },
    addBtn: {
        backgroundColor: MINT,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 24,
    },
    addBtnText: { fontSize: 14, fontWeight: '800', color: WHITE },

    // Search
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.10)',
        borderRadius: 14,
        paddingHorizontal: 14,
        gap: 8,
    },
    searchIcon: { fontSize: 15 },
    searchInput: {
        flex: 1,
        height: 44,
        fontSize: 14,
        color: WHITE,
        fontWeight: '500',
    },
    clearIcon: { fontSize: 14, color: 'rgba(255,255,255,0.5)', paddingHorizontal: 4 },

    // Filter chips
    filtersWrapper: { backgroundColor: BG, paddingTop: 16, paddingBottom: 4 },
    filtersContent: { paddingHorizontal: 24, gap: 8 },
    chip: {
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 50,
        backgroundColor: WHITE,
        borderWidth: 1.5,
        borderColor: BORDER,
    },
    chipActive: { backgroundColor: MINT, borderColor: MINT },
    chipText: { fontSize: 13, fontWeight: '600', color: SLATE },
    chipTextActive: { color: WHITE },

    // List
    list: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24 },

    // Empty state
    empty: { alignItems: 'center', paddingVertical: 60 },
    emptyIcon: { fontSize: 40, marginBottom: 12 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: NAVY, marginBottom: 6 },
    emptySub: { fontSize: 13, color: SLATE, textAlign: 'center' },
});

