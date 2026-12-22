import type {CapacitorConfig} from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.sukhan.mobile',
  appName: 'Sukhan',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  backgroundColor: '#0E1116',
};

export default config;
