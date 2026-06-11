import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'ob_';

export const OnboardingSession = {
  setName: (v: string) => AsyncStorage.setItem(`${PREFIX}name`, v),
  getName: async () => (await AsyncStorage.getItem(`${PREFIX}name`)) ?? '',

  setSport: (v: string) => AsyncStorage.setItem(`${PREFIX}sport`, v),
  getSport: async () => (await AsyncStorage.getItem(`${PREFIX}sport`)) ?? '',

  setAge: (v: string) => AsyncStorage.setItem(`${PREFIX}age`, v),
  getAge: async () => (await AsyncStorage.getItem(`${PREFIX}age`)) ?? '',

  setGender: (v: string) => AsyncStorage.setItem(`${PREFIX}gender`, v),
  getGender: async () => (await AsyncStorage.getItem(`${PREFIX}gender`)) ?? '',

  setGoal: (v: string) => AsyncStorage.setItem(`${PREFIX}goal`, v),
  getGoal: async () => (await AsyncStorage.getItem(`${PREFIX}goal`)) ?? '',

  setFrequency: (v: string) => AsyncStorage.setItem(`${PREFIX}frequency`, v),
  getFrequency: async () => (await AsyncStorage.getItem(`${PREFIX}frequency`)) ?? '',

  setBarrier: (v: string) => AsyncStorage.setItem(`${PREFIX}barrier`, v),
  getBarrier: async () => (await AsyncStorage.getItem(`${PREFIX}barrier`)) ?? '',

  setCommitment: (v: string) => AsyncStorage.setItem(`${PREFIX}commitment`, v),
  getCommitment: async () => (await AsyncStorage.getItem(`${PREFIX}commitment`)) ?? '',

  setRecommendedMode: (v: string) => AsyncStorage.setItem(`${PREFIX}mode`, v),
  getRecommendedMode: async () => (await AsyncStorage.getItem(`${PREFIX}mode`)) ?? 'impulso',

  setPreferredTheme: (v: string) => AsyncStorage.setItem(`${PREFIX}theme`, v),
  getPreferredTheme: async () => await AsyncStorage.getItem(`${PREFIX}theme`),

  setPreferredIcon: (v: string) => AsyncStorage.setItem(`${PREFIX}icon`, v),
  getPreferredIcon: async () => await AsyncStorage.getItem(`${PREFIX}icon`),

  setNotifCount: (v: number) => AsyncStorage.setItem(`${PREFIX}notif_count`, String(v)),
  getNotifCount: async () =>
    parseInt((await AsyncStorage.getItem(`${PREFIX}notif_count`)) ?? '3'),

  clear: async () => {
    const keys = [
      'name',
      'sport',
      'age',
      'gender',
      'goal',
      'frequency',
      'barrier',
      'commitment',
      'mode',
      'theme',
      'icon',
      'notif_count',
    ];
    await Promise.all(keys.map(k => AsyncStorage.removeItem(`${PREFIX}${k}`)));
  },
};
