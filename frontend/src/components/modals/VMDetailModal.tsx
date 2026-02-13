import React, { useEffect, useState } from 'react';
import { Modal, Descriptions, Table, Tabs, Spin } from 'antd';
import { prismService } from '../../services/api';
import { formatBytes } from '../../utils/formatBytes';
import type { VMDetail } from '../../types';

interface VMDetailModalProps {
  visible: boolean;
  onCancel: () => void;
  prismElementId: string;
  vmUuid: string | null;
}

const VMDetailModal: React.FC<VMDetailModalProps> = ({ visible, onCancel, prismElementId, vmUuid }) => {
  const [vm, setVm] = useState<VMDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && prismElementId && vmUuid) {
      fetchVMDetail();
    }
  }, [visible, prismElementId, vmUuid]);

  const fetchVMDetail = async () => {
    setLoading(true);
    try {
      const response = await prismService.getVMDetail(prismElementId, vmUuid!);
      setVm(response.data);
    } catch (error) {
      console.error('Failed to fetch VM detail', error);
    } finally {
      setLoading(false);
    }
  };

  const diskColumns = [
    { title: 'Disk Address', dataIndex: ['disk_address', 'device_bus'], render: (_: any, record: any) => `${record.disk_address?.device_bus || ''} ${record.disk_address?.device_index ?? ''}` },
    {
      title: 'Size', dataIndex: 'size_bytes', render: (val: number, record: any) => {
        const size = val || record.size || record.size_bytes;
        return size ? formatBytes(size) : '-';
      }
    },
    { title: 'Container', dataIndex: 'storage_container_uuid', render: (val: string) => val || '-' },
  ];

  const nicColumns = [
    { title: 'MAC Address', dataIndex: 'mac_address' },
    { title: 'IP Addresses', dataIndex: 'ip_addresses', render: (ips: string[]) => ips?.join(', ') || '-' },
    { title: 'Network', dataIndex: 'network_name', render: (val: string | undefined, record: any) => val || record.network_uuid || '-' },
  ];

  const items = vm ? [
    {
      key: '1',
      label: 'Disks',
      children: <Table dataSource={vm.disks} columns={diskColumns} rowKey={(record) => record.disk_address?.device_index ?? Math.random()} pagination={false} />,
    },
    {
      key: '2',
      label: 'NICs',
      children: <Table dataSource={vm.nics} columns={nicColumns} rowKey="mac_address" pagination={false} />,
    },
    {
      key: '3',
      label: 'Volume Groups',
      children: <Table dataSource={vm.volume_groups} columns={[{ title: 'Name', dataIndex: 'name' }]} rowKey="uuid" pagination={false} />,
    },
  ] : [];

  return (
    <Modal
      title={vm ? `VM Details: ${vm.name}` : 'VM Details'}
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={800}
    >
      <Spin spinning={loading}>
        {vm && (
          <>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="Name">{vm.name}</Descriptions.Item>
              <Descriptions.Item label="Power State">{vm.power_state}</Descriptions.Item>
              <Descriptions.Item label="vCPUs">{vm.num_vcpus}</Descriptions.Item>
              <Descriptions.Item label="Memory (MB)">{vm.memory_mb}</Descriptions.Item>
              <Descriptions.Item label="Host">{vm.host_name || vm.host_uuid || '-'}</Descriptions.Item>
            </Descriptions>
            <Tabs defaultActiveKey="1" items={items} style={{ marginTop: 16 }} />
          </>
        )}
      </Spin>
    </Modal>
  );
};

export default VMDetailModal;
