import type { OneProjectOptions } from 'one';

export default {
  web: { defaultRenderMode: 'spa' },
  app: { name: 'XplatBenchOne', scheme: 'xplatbench-one' },
  router: {
    linking: {
      scheme: ['xplatbench-one', 'xplatbench'],
    },
  },
  native: {
    app: {
      ios: {
        bundleId: 'org.xplatbench.one',
        ...(process.env.TEAM ? { teamId: process.env.TEAM } : {}),
        infoPlist: {
          NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
          NSLocalNetworkUsageDescription: 'Connect to the local benchmark harness.',
        },
      },
      android: {
        applicationId: 'org.xplatbench.one',
      },
    },
  },
} satisfies OneProjectOptions;
