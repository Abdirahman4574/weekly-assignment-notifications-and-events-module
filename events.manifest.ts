export interface ApiModuleManifest {
  id: string;
  name: string;
  path: string;
  featureFlag: string;
  apiBasePath: string;
  version: number;
}

export const EVENTS_MODULE_MANIFEST: ApiModuleManifest = {
  id: 'events',
  name: 'Events',
  path: '/events',
  featureFlag: 'ENABLE_EVENTS_MODULE',
  apiBasePath: '/api/events',
  version: 1,
};
