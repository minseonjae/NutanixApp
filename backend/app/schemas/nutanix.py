from pydantic import BaseModel
from typing import List, Optional, Dict, Any


class ClusterInfo(BaseModel):
    uuid: str
    name: str
    cluster_external_ipaddress: Optional[str] = None
    cluster_external_data_services_ipaddress: Optional[str] = None
    timezone: Optional[str] = None
    version: Optional[str] = None
    num_nodes: int = 0


class ClusterStats(BaseModel):
    controller_avg_io_latency_usecs: Optional[float] = None
    controller_avg_read_io_latency_usecs: Optional[float] = None
    controller_avg_write_io_latency_usecs: Optional[float] = None
    controller_num_iops: Optional[float] = None
    controller_io_bandwidth_kBps: Optional[float] = None
    controller_num_read_iops: Optional[float] = None
    controller_num_write_iops: Optional[float] = None


class VMNic(BaseModel):
    mac_address: str
    ip_addresses: List[str] = []
    network_uuid: Optional[str] = None
    vlan_id: Optional[int] = None


class VMDisk(BaseModel):
    disk_address: Optional[Dict[str, Any]] = None
    size_bytes: Optional[int] = None
    storage_container_uuid: Optional[str] = None


class VMSummary(BaseModel):
    uuid: str
    name: str
    power_state: str
    num_vcpus: int = 0
    memory_mb: int = 0


class VMDetail(VMSummary):
    host_uuid: Optional[str] = None
    host_name: Optional[str] = None
    disks: List[VMDisk] = []
    nics: List[VMNic] = []
    volume_group_uuids: List[str] = []
    affinity_host_uuids: List[str] = []


class VMStats(BaseModel):
    total_vms: int = 0
    powered_on: int = 0
    powered_off: int = 0


class HostHardware(BaseModel):
    cpu_model: Optional[str] = None
    num_cpu_cores: int = 0
    num_cpu_sockets: int = 0
    memory_capacity_bytes: int = 0


class HostSummary(BaseModel):
    uuid: str
    name: str
    serial: Optional[str] = None
    block_model: Optional[str] = None
    block_serial: Optional[str] = None
    num_vms: int = 0
    num_cpu_cores: int = 0
    num_cpu_sockets: int = 0
    cpu_model: Optional[str] = None
    memory_capacity_in_bytes: int = 0
    hypervisor_full_name: Optional[str] = None
    host_ip: Optional[str] = None
    cvm_ip: Optional[str] = None
    ipmi_ip: Optional[str] = None


class HostDetail(HostSummary):
    hardware: HostHardware
    disk_count: int = 0
    storage_capacity_bytes: int = 0


class StorageContainer(BaseModel):
    uuid: str
    name: str
    usage_bytes: int = 0
    capacity_bytes: int = 0
    max_capacity_bytes: int = 0
    replication_factor: int = 2
    compression_enabled: bool = False
    compression_delay_in_secs: Optional[int] = None
    finger_print_on_write: Optional[str] = None
    on_disk_dedup: Optional[str] = None
    erasure_code: Optional[str] = None
    nfs_whitelist: List[str] = []
    nfs_whitelist_inherited: bool = True


class VolumeGroup(BaseModel):
    uuid: str
    name: str
    disk_count: int = 0
    total_size_bytes: int = 0
    attachment_list: List[str] = []
    iscsi_target: Optional[str] = None
    enabled_authentications: Optional[str] = None
    flash_mode_enabled: bool = False
    description: Optional[str] = None


class StorageStats(BaseModel):
    container_count: int = 0
    volume_group_count: int = 0


class Alert(BaseModel):
    uuid: str
    alert_title: str
    severity: str
    created_time_stamp_in_usecs: int
    resolved: bool = False
    message: Optional[str] = None


class AlertSummary(BaseModel):
    total: int = 0
    critical: int = 0
    warning: int = 0
    info: int = 0
