export interface PrismElement {
  id: string;
  name: string;
  address: string;
  port: number;
  username: string;
  cluster_name?: string;
}

export interface ClusterInfo {
  name: string;
  version: string;
  timezone: string;
  num_nodes: number;
}

export interface VMStats {
  total_vms: number;
  powered_on: number;
  powered_off: number;
}

export interface VM {
  uuid: string;
  name: string;
  power_state: string;
  num_vcpus: number;
  memory_mb: number;
  host_uuid?: string;
}

export interface VMDetail extends VM {
  disks: any[];
  nics: any[];
  volume_groups: any[];
  host_affinity?: any;
  host_name?: string;
}

export interface HostHardware {
  cpu_model?: string;
  num_cpu_cores: number;
  num_cpu_sockets: number;
  memory_capacity_bytes: number;
}

export interface Host {
  uuid: string;
  name: string;
  num_cpu_cores: number;
  memory_capacity_in_bytes: number;
  cpu_model?: string;
  num_cpu_sockets: number;
  serial?: string;
  block_model?: string;
  block_serial?: string;
  num_vms?: number;
  hypervisor_full_name?: string;
  host_ip?: string;
  cvm_ip?: string;
  ipmi_ip?: string;
  // HostDetail fields
  hardware?: HostHardware;
  disk_count?: number;
  storage_capacity_bytes?: number;
}

export interface StorageStats {
  container_count: number;
  volume_group_count: number;
}

export interface StorageContainer {
  uuid: string;
  name: string;
  usage_bytes: number;
  capacity_bytes: number;
  max_capacity_bytes: number;
  replication_factor: number;
  compression_enabled: boolean;
  compression_delay_in_secs?: number;
  finger_print_on_write?: string;
  on_disk_dedup?: string;
  erasure_code?: string;
  nfs_whitelist: string[];
  nfs_whitelist_inherited: boolean;
}

export interface VolumeGroup {
  uuid: string;
  name: string;
  disk_count: number;
  total_size_bytes: number;
  attachment_list: string[];
  iscsi_target?: string;
  enabled_authentications?: string;
  flash_mode_enabled: boolean;
  description?: string;
}

export interface AlertSummary {
  total: number;
  critical: number;
  warning: number;
  info: number;
}

export interface Alert {
  uuid: string;
  alert_title: string;
  title?: string;
  severity: string;
  created_time_stamp_in_usecs: number;
  resolved: boolean;
  message?: string;
}

export interface ControllerStats {
  controller_num_iops: number;
  controller_io_bandwidth_kBps: number;
  controller_avg_io_latency_usecs: number;
}
