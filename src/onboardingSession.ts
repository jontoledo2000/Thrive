import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'ob_';

export const OnboardingSession = {
  setName: (v: string) => AsyncStorage.setItem(`${PREFIX}name`, v),
  getName: async () => (await AsyncStorage.getItem(`${PREFIX}name`)) ?? '',

  setSport: (v: string) => AsyncStorage.setItem(`${PREFIX}sport`, v),
  getSport: async () => (await AsyncStorage.getItem(`${PREFIX}sport`)) ?? '',

  setBarrier: (v: string) => AsyncStorage.setItem(`${PREFIX}barrier`, v),
  getBarrier: async () => (await AsyncStorage.getItem(`${PREFIX}barrier`)) ?? '',

  setCommitment: (v: string) => AsyncStorage.setItem(`${PREFIX}commitment`, v),
  getCommitment: async () => (await AsyncStorage.getItem(`${PREFIX}commitment`)) ?? '',

  setRecommendedMode: (v: string) => AsyncStorage.setItem(`${PREFIX}mode`, v),
  getRecommendedMode: async () => (await AsyncStorage.getItem(`${PREFIX}mode`)) ?? 'impulso',

  setNotifCount: (v: number) => AsyncStorage.setItem(`${PREFIX}notif_count`, String(v)),
  getNotifCount: async () =>
    parseInt((await AsyncStorage.getItem(`${PREFIX}notif_count`)) ?? '3'),

  clear: async () => {
    const keys = ['name', 'sport', 'barrier', 'commitment', 'mode', 'notif_count'];
    await Promise.all(keys.map(k => AsyncStorage.removeItem(`${PREFIX}${k}`)));
  },
};
