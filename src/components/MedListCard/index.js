import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const WHITE = '#FFFFFF';
const BG = '#F2F5F9';

const STATUS_CONFIG = {
    Active: { label: '● Active', bg: '#E6F9F5', text: '#00A885' },
    Refill: { label: '⚠ Refill', bg: '#FFF4E5', text: '#E07C00' },
    Completed: { label: '✓ Completed', bg: '#F0F0F0', text: '#6B7A8D' },
};

const MedListCard = ({ item, onEdit, onDelete }) => {
    const status = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.Active;

    return (
        <View style={styles.card}>
            {/* Color bar */}
            <View style={[styles.bar, { backgroundColor: item.color }]} />

            <View style={styles.body}>
                {/* Top row: name + status badge */}
                <View style={styles.topRow}>
                    <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                    <View style={[styles.badge, { backgroundColor: status.bg }]}>
                        <Text style={[styles.badgeText, { color: status.text }]}>
                            {status.label}
                        </Text>
                    </View>
                </View>


                {/* Dose + form */}
                <Text style={styles.dose}>{item.dose}  ·  {item.form}</Text>

                {/* Doctor */}
                {item.doctor ? (
                    <Text style={styles.doctor}>Dr. {item.doctor}</Text>
                ) : null}

                {/* Custom Time and First Slot */}
                <View style={styles.timesRow}>
                    {item.customTime ? (
                        <View style={styles.timeChip}>
                            <Text style={styles.timeText}>{item.customTime}</Text>
                        </View>
                    ) : null}
                    {item.times && item.times.length > 0 ? (
                        <View style={styles.timeChip}>
                            <Text style={styles.timeText}>{item.times[0]}</Text>
                        </View>
                    ) : null}
                </View>

                {/* Tablets remaining bar */}
                {item.status !== 'Completed' && (
                    <View style={styles.refillRow}>
                        <View style={styles.progressTrack}>
                            <View
                                style={[
                                    styles.progressFill,
                                    {
                                        width: `${Math.min(100, (item.tabletsLeft / item.totalQty) * 100)}%`,
                                        backgroundColor: item.tabletsLeft <= 5 ? '#FF9F43' : item.color,
                                    },
                                ]}
                            />
                        </View>
                        <Text style={styles.tabletsLeft}>{item.tabletsLeft} left</Text>
                    </View>
                )}

                {/* Actions */}
                <View style={styles.actions}>
                    <TouchableOpacity style={styles.editBtn} onPress={() => onEdit?.(item)} activeOpacity={0.8}>
                        <Text style={styles.editText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete?.(item.id)} activeOpacity={0.8}>
                        <Text style={styles.deleteText}>Delete</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: WHITE,
        borderRadius: 18,
        marginBottom: 14,
        overflow: 'hidden',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
    },
    bar: { width: 5, alignSelf: 'stretch' },
    body: { flex: 1, padding: 16 },

    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    name: { fontSize: 16, fontWeight: '800', color: NAVY, flex: 1, marginRight: 8 },

    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    badgeText: { fontSize: 11, fontWeight: '700' },

    dose: { fontSize: 13, color: SLATE, fontWeight: '500', marginBottom: 3 },
    doctor: { fontSize: 12, color: '#8A9BAE', marginBottom: 8 },

    timesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
    timeChip: {
        backgroundColor: BG,
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: '#DDE6F0',
    },
    timeText: { fontSize: 11, fontWeight: '600', color: SLATE },

    refillRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    progressTrack: {
        flex: 1,
        height: 5,
        backgroundColor: '#EEF2F7',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: { height: '100%', borderRadius: 4 },
    tabletsLeft: { fontSize: 11, fontWeight: '600', color: SLATE, minWidth: 40, textAlign: 'right' },

    actions: { flexDirection: 'row', gap: 8 },
    editBtn: {
        flex: 1,
        backgroundColor: '#F0FDFB',
        paddingVertical: 8,
        borderRadius: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#00C9A7',
    },
    editText: { fontSize: 13, fontWeight: '700', color: '#00C9A7' },
    deleteBtn: {
        flex: 1,
        backgroundColor: '#FFF0F0',
        paddingVertical: 8,
        borderRadius: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FF5252',
    },
    deleteText: { fontSize: 13, fontWeight: '700', color: '#FF5252' },
});

export default MedListCard;
