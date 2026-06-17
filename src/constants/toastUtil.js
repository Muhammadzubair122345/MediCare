import Toast from 'react-native-toast-message';

const toastUtils = {
  showSuccess: async (title, message, visibilityTime = 4000) => {
    Toast.show({
      type: 'success',
      text1: title,
      text2: message,
      visibilityTime,
    });
  },
  showError: async (title, message, visibilityTime = 4000, opts = {}) => {
    if (opts.upgrade) {
      Toast.show({
        type: 'upgrade',
        text1: title,
        text2: message,
        visibilityTime,
        props: { onUpgrade: opts.onUpgrade || (() => { }) },
      });
    } else {
      Toast.show({
        type: 'error',
        text1: title,
        text2: message,
        visibilityTime,
        props: opts.props || undefined,
      });
    }
  },
  showInfo: async (title, message, visibilityTime = 4000) => {
    Toast.show({
      type: 'info',
      text1: title,
      text2: message,
      visibilityTime,
    });
  },
};

export default toastUtils;
