import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

export const getCurrentUserProfile = async () => {
    const user = auth().currentUser;
    if (!user) return null;
    const doc = await firestore().collection('users').doc(user.uid).get();
    return doc.exists ? doc.data() : null;
};
