import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Typography, Spin, message, Modal, Descriptions, Checkbox, Divider } from 'antd';
import { DownloadOutlined, ArrowLeftOutlined, CheckOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { prismService } from '../services/api';
import type { Alert } from '../types';
import { saveAs } from 'file-saver';

const { Title } = Typography;

const AlertListPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [resolving, setResolving] = useState(false);

    // Detail modal state
    const [detailVisible, setDetailVisible] = useState(false);
    const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

    // Export modal state
    const [exportModalVisible, setExportModalVisible] = useState(false);
    const [exportSeverities, setExportSeverities] = useState<string[]>(['critical', 'warning', 'info']);
    const [exportStatuses, setExportStatuses] = useState<string[]>(['active', 'resolved']);

    useEffect(() => {
        if (id) {
            fetchAlerts();
        }
    }, [id]);

    const fetchAlerts = async () => {
        setLoading(true);
        try {
            // Fetch both unresolved and resolved alerts
            const [unresolvedRes, resolvedRes] = await Promise.all([
                prismService.getAlerts(id!),
                prismService.getAlerts(id!, true),
            ]);
            setAlerts([...unresolvedRes.data, ...resolvedRes.data]);
        } catch (error) {
            console.error('Failed to fetch alerts', error);
        } finally {
            setLoading(false);
        }
    };

    const handleResolve = async (alertUuid: string) => {
        try {
            await prismService.resolveAlert(id!, alertUuid);
            message.success('Alert resolved');
            setDetailVisible(false);
            setSelectedAlert(null);
            fetchAlerts();
        } catch (error) {
            message.error('Failed to resolve alert');
        }
    };

    const handleBulkResolve = async () => {
        if (selectedRowKeys.length === 0) {
            message.warning('Please select alerts to resolve.');
            return;
        }
        setResolving(true);
        try {
            await Promise.all(
                selectedRowKeys.map((key) => prismService.resolveAlert(id!, key as string))
            );
            message.success(`${selectedRowKeys.length} alert(s) resolved`);
            setSelectedRowKeys([]);
            fetchAlerts();
        } catch (error) {
            message.error('Failed to resolve some alerts');
        } finally {
            setResolving(false);
        }
    };

    const handleExportJson = () => {
        const filtered = alerts.filter(a => {
            const matchSeverity = exportSeverities.includes(a.severity.toLowerCase());
            const matchStatus = exportStatuses.includes(a.resolved ? 'resolved' : 'active');
            return matchSeverity && matchStatus;
        });
        if (filtered.length === 0) {
            message.warning('No alerts match the selected filters.');
            return;
        }
        const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
        saveAs(blob, `alerts-${id}.json`);
        setExportModalVisible(false);
        message.success(`Exported ${filtered.length} alert(s)`);
    };

    const showDetail = (alert: Alert) => {
        setSelectedAlert(alert);
        setDetailVisible(true);
    };

    const getSeverityColor = (severity: string) => {
        switch (severity.toLowerCase()) {
            case 'critical': return 'red';
            case 'warning': return 'orange';
            case 'info': return 'blue';
            default: return 'default';
        }
    };

    const columns = [
        { title: 'Title', dataIndex: 'alert_title', key: 'title', ellipsis: true, width: '40%' },
        {
            title: 'Severity',
            dataIndex: 'severity',
            key: 'severity',
            width: 120,
            render: (severity: string) => <Tag color={getSeverityColor(severity)}>{severity.toUpperCase()}</Tag>,
            filters: [
                { text: 'Critical', value: 'critical' },
                { text: 'Warning', value: 'warning' },
                { text: 'Info', value: 'info' },
            ],
            onFilter: (value: any, record: Alert) => record.severity.toLowerCase() === value,
        },
        {
            title: 'Created',
            dataIndex: 'created_time_stamp_in_usecs',
            key: 'created',
            width: 180,
            render: (usecs: number) => new Date(usecs / 1000).toLocaleString(),
            sorter: (a: Alert, b: Alert) => a.created_time_stamp_in_usecs - b.created_time_stamp_in_usecs,
        },
        {
            title: 'Status',
            dataIndex: 'resolved',
            key: 'resolved',
            width: 100,
            render: (resolved: boolean) => (
                <Tag color={resolved ? 'green' : 'volcano'}>{resolved ? 'Resolved' : 'Active'}</Tag>
            ),
            filters: [
                { text: 'Active', value: false },
                { text: 'Resolved', value: true },
            ],
            onFilter: (value: any, record: Alert) => record.resolved === value,
        },
        {
            title: 'Actions',
            key: 'actions',
            width: 90,
            align: 'center' as const,
            render: (_: any, record: Alert) => (
                <Button type="link" size="small" icon={<InfoCircleOutlined />} onClick={() => showDetail(record)}>
                    Details
                </Button>
            ),
        },
    ];

    // Only allow selecting unresolved alerts for bulk resolve
    const rowSelection = {
        selectedRowKeys,
        onChange: (newSelectedRowKeys: React.Key[]) => {
            setSelectedRowKeys(newSelectedRowKeys);
        },
        getCheckboxProps: (record: Alert) => ({
            disabled: record.resolved,
        }),
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Space>
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${id}`)}>Back</Button>
                    <Title level={3} style={{ margin: 0 }}>Alerts</Title>
                </Space>
                <Space>
                    {selectedRowKeys.length > 0 && (
                        <Button
                            type="primary"
                            danger
                            icon={<CheckOutlined />}
                            loading={resolving}
                            onClick={handleBulkResolve}
                        >
                            Resolve Selected ({selectedRowKeys.length})
                        </Button>
                    )}
                    <Button icon={<DownloadOutlined />} onClick={() => setExportModalVisible(true)}>Export JSON</Button>
                </Space>
            </div>

            <Spin spinning={loading}>
                <Table
                    rowSelection={rowSelection}
                    dataSource={alerts}
                    columns={columns}
                    rowKey="uuid"
                    pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (total) => `Total ${total} alerts` }}
                />
            </Spin>

            {/* Alert Detail Modal */}
            <Modal
                title="Alert Details"
                open={detailVisible}
                onCancel={() => { setDetailVisible(false); setSelectedAlert(null); }}
                footer={[
                    <Button key="close" onClick={() => { setDetailVisible(false); setSelectedAlert(null); }}>
                        Close
                    </Button>,
                    ...(selectedAlert && !selectedAlert.resolved ? [
                        <Button
                            key="resolve"
                            type="primary"
                            danger
                            icon={<CheckOutlined />}
                            onClick={() => handleResolve(selectedAlert.uuid)}
                        >
                            Resolve
                        </Button>
                    ] : []),
                ]}
                width={600}
            >
                {selectedAlert && (
                    <Descriptions column={1} bordered size="small">
                        <Descriptions.Item label="Title">{selectedAlert.alert_title}</Descriptions.Item>
                        <Descriptions.Item label="Severity">
                            <Tag color={getSeverityColor(selectedAlert.severity)}>{selectedAlert.severity.toUpperCase()}</Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="Status">
                            <Tag color={selectedAlert.resolved ? 'green' : 'volcano'}>
                                {selectedAlert.resolved ? 'Resolved' : 'Active'}
                            </Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="Created">
                            {new Date(selectedAlert.created_time_stamp_in_usecs / 1000).toLocaleString()}
                        </Descriptions.Item>
                        <Descriptions.Item label="UUID">{selectedAlert.uuid}</Descriptions.Item>
                        {selectedAlert.message && (
                            <Descriptions.Item label="Message">{selectedAlert.message}</Descriptions.Item>
                        )}
                    </Descriptions>
                )}
            </Modal>

            {/* Export Options Modal */}
            <Modal
                title="Export Alerts"
                open={exportModalVisible}
                onCancel={() => setExportModalVisible(false)}
                onOk={handleExportJson}
                okText="Export JSON"
                okButtonProps={{ icon: <DownloadOutlined /> }}
                width={400}
            >
                <div style={{ marginBottom: 16 }}>
                    <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>Severity</Typography.Text>
                    <Checkbox.Group
                        value={exportSeverities}
                        onChange={(values) => setExportSeverities(values as string[])}
                        options={[
                            { label: <Tag color="red">Critical</Tag>, value: 'critical' },
                            { label: <Tag color="orange">Warning</Tag>, value: 'warning' },
                            { label: <Tag color="blue">Info</Tag>, value: 'info' },
                        ]}
                    />
                </div>
                <Divider style={{ margin: '12px 0' }} />
                <div>
                    <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>Status</Typography.Text>
                    <Checkbox.Group
                        value={exportStatuses}
                        onChange={(values) => setExportStatuses(values as string[])}
                        options={[
                            { label: <Tag color="volcano">Active</Tag>, value: 'active' },
                            { label: <Tag color="green">Resolved</Tag>, value: 'resolved' },
                        ]}
                    />
                </div>
            </Modal>
        </div>
    );
};

export default AlertListPage;
