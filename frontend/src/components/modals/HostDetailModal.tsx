import React, { useEffect, useState } from 'react';
import { Modal, Descriptions, Spin } from 'antd';
import { prismService } from '../../services/api';
import { formatBytes } from '../../utils/formatBytes';
import type { Host } from '../../types';

interface HostDetailModalProps {
  visible: boolean;
  onCancel: () => void;
  prismElementId: string;
  hostUuid: string | null;
}

const HostDetailModal: React.FC<HostDetailModalProps> = ({ visible, onCancel, prismElementId, hostUuid }) => {
  const [host, setHost] = useState<Host | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && prismElementId && hostUuid) {
      fetchHostDetail();
    }
  }, [visible, prismElementId, hostUuid]);

  const fetchHostDetail = async () => {
    setLoading(true);
    try {
      const response = await prismService.getHostDetail(prismElementId, hostUuid!);
      setHost(response.data);
    } catch (error) {
      console.error('Failed to fetch Host detail', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={host ? `Host Details: ${host.name}` : 'Host Details'}
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={800}
    >
      <Spin spinning={loading}>
        {host && (
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="Name" span={2}>{host.name}</Descriptions.Item>

            <Descriptions.Item label="Host IP">{host.host_ip || '-'}</Descriptions.Item>
            <Descriptions.Item label="CVM IP">{host.cvm_ip || '-'}</Descriptions.Item>
            <Descriptions.Item label="IPMI IP">{host.ipmi_ip || '-'}</Descriptions.Item>

            <Descriptions.Item label="Serial">{host.serial || '-'}</Descriptions.Item>
            <Descriptions.Item label="Block Model">{host.block_model || '-'}</Descriptions.Item>
            <Descriptions.Item label="Block Serial">{host.block_serial || '-'}</Descriptions.Item>
            <Descriptions.Item label="VMs">{host.num_vms ?? '-'}</Descriptions.Item>

            <Descriptions.Item label="CPU Model" span={2}>{host.hardware?.cpu_model || host.cpu_model || '-'}</Descriptions.Item>
            <Descriptions.Item label="CPU Cores">{host.hardware?.num_cpu_cores || host.num_cpu_cores}</Descriptions.Item>
            <Descriptions.Item label="CPU Sockets">{host.hardware?.num_cpu_sockets || host.num_cpu_sockets}</Descriptions.Item>
            <Descriptions.Item label="Memory">{formatBytes(host.hardware?.memory_capacity_bytes || host.memory_capacity_in_bytes)}</Descriptions.Item>
            <Descriptions.Item label="Disk Count">{host.disk_count ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="Storage Capacity" span={2}>
              {host.storage_capacity_bytes ? formatBytes(host.storage_capacity_bytes) : '-'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Spin>
    </Modal>
  );
};

export default HostDetailModal;
