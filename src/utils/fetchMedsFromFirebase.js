import { getAuth } from '@react-native-firebase/auth';
import { getFirestore, collection, getDocs } from '@react-native-firebase/firestore';

export const fetchMedsFromFirebase = async () => {
    const auth = getAuth();
    const firestore = getFirestore();
    const user = auth.currentUser;
    if (!user) return [];
    const medsCol = collection(firestore, 'users', user.uid, 'medications');
    const snapshot = await getDocs(medsCol);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
