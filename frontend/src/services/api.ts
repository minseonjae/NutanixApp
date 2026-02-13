import axios from 'axios';

const API_BASE_URL = '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const prismService = {
  // Prism Elements
  getPrismElements: () => api.get('/prism-elements'),
  registerPrismElement: (data: any) => api.post('/prism-elements', data),
  deletePrismElement: (id: string) => api.delete(`/prism-elements/${id}`),

  // Cluster
  getCluster: (id: string) => api.get(`/prism-elements/${id}/cluster`),
  getClusterStats: (id: string) => api.get(`/prism-elements/${id}/cluster/stats`),

  // VMs
  getVMs: (id: string) => api.get(`/prism-elements/${id}/vms`),
  getVMStats: (id: string) => api.get(`/prism-elements/${id}/vms/stats`),
  getVMDetail: (id: string, uuid: string) => api.get(`/prism-elements/${id}/vms/${uuid}`),

  // Hosts
  getHosts: (id: string) => api.get(`/prism-elements/${id}/hosts`),
  getHostDetail: (id: string, uuid: string) => api.get(`/prism-elements/${id}/hosts/${uuid}`),

  // Storage
  getStorageStats: (id: string) => api.get(`/prism-elements/${id}/storage/stats`),
  getStorageContainers: (id: string) => api.get(`/prism-elements/${id}/storage/containers`),
  getVolumeGroups: (id: string) => api.get(`/prism-elements/${id}/storage/volume-groups`),

  // Alerts
  getAlertsSummary: (id: string) => api.get(`/prism-elements/${id}/alerts/summary`),
  getAlerts: (id: string, resolved?: boolean) => api.get(`/prism-elements/${id}/alerts`, { params: resolved !== undefined ? { resolved } : {} }),
  resolveAlert: (id: string, uuid: string) => api.post(`/prism-elements/${id}/alerts/${uuid}/resolve`),

  // Export
  exportJson: (id: string) => api.get(`/prism-elements/${id}/export/json`, { responseType: 'blob' }),
  exportExcel: (id: string) => api.get(`/prism-elements/${id}/export/excel`, { responseType: 'blob' }),
  exportVMsCustom: (id: string, columns: string[], networkSeparator: string, format: string) => api.post(`/prism-elements/${id}/vms/export`, { columns, network_separator: networkSeparator, format }, { responseType: 'blob' }),
};

export default api;
