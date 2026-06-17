import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView } from 'react-native';

const { width } = Dimensions.get('window');

const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);

const hours = range(1, 12);
const minutes = range(0, 59);
const ampm = ['AM', 'PM'];

export default function TimePickerModal({ visible, onClose, onSelect, initial }) {
    const [selectedHour, setSelectedHour] = React.useState(initial?.hour || 7);
    const [selectedMinute, setSelectedMinute] = React.useState(initial?.minute || 30);
    const [selectedAMPM, setSelectedAMPM] = React.useState(initial?.ampm || 'AM');

    React.useEffect(() => {
        if (visible && initial) {
            setSelectedHour(initial.hour || 7);
            setSelectedMinute(initial.minute || 30);
            setSelectedAMPM(initial.ampm || 'AM');
        }
    }, [visible, initial]);

    const handleSelect = () => {
        const hourStr = selectedHour.toString().padStart(2, '0');
        const minStr = selectedMinute.toString().padStart(2, '0');
        onSelect(`${hourStr}:${minStr} ${selectedAMPM}`);
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>
                <View style={styles.modalBox}>
                    <Text style={styles.title}>Select Time</Text>
                    <View style={styles.pickerRow}>
                        <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                            {hours.map(h => (
                                <TouchableOpacity key={h} onPress={() => setSelectedHour(h)}>
                                    <Text style={[styles.pickerItem, selectedHour === h && styles.selected]}>{h.toString().padStart(2, '0')}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <Text style={styles.colon}>:</Text>
                        <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                            {minutes.map(m => (
                                <TouchableOpacity key={m} onPress={() => setSelectedMinute(m)}>
                                    <Text style={[styles.pickerItem, selectedMinute === m && styles.selected]}>{m.toString().padStart(2, '0')}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                            {ampm.map(ap => (
                                <TouchableOpacity key={ap} onPress={() => setSelectedAMPM(ap)}>
                                    <Text style={[styles.pickerItem, selectedAMPM === ap && styles.selected]}>{ap}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                    <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.btn} onPress={onClose}><Text style={styles.btnText}>Cancel</Text></TouchableOpacity>
                        <TouchableOpacity style={[styles.btn, styles.btnActive]} onPress={handleSelect}><Text style={[styles.btnText, styles.btnActiveText]}>Select</Text></TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
    modalBox: { backgroundColor: '#fff', borderRadius: 18, padding: 24, width: width * 0.8, alignItems: 'center' },
    title: { fontSize: 18, fontWeight: '700', marginBottom: 18 },
    pickerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
    picker: { height: 120, width: 54 },
    pickerItem: { fontSize: 22, paddingVertical: 6, textAlign: 'center', color: '#4A6070' },
    selected: { color: '#00C9A7', fontWeight: 'bold', fontSize: 26 },
    colon: { fontSize: 22, marginHorizontal: 4, color: '#4A6070' },
    btnRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
    btn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#F2F5F9', marginHorizontal: 4, alignItems: 'center' },
    btnActive: { backgroundColor: '#00C9A7' },
    btnText: { fontSize: 15, color: '#4A6070', fontWeight: '600' },
    btnActiveText: { color: '#fff' },
});
