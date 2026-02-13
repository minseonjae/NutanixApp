import React, { useState } from 'react';
import { Modal, Checkbox, Row, Col, Typography, Button, message, Divider, Radio, Space } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { prismService } from '../../services/api';
import { saveAs } from 'file-saver';

const { Text } = Typography;

interface VMExportModalProps {
    visible: boolean;
    onCancel: () => void;
    prismElementId: string;
}

const AVAILABLE_COLUMNS = {
    "Basic": ["Name", "UUID", "Power State", "vCPUs", "Memory (MB)", "Description"],
    "Host": ["Host Name", "Host UUID"],
    "Storage": ["Disk Count", "Total Storage (GB)", "Storage Containers"],
    "Networking": ["IP Addresses", "MAC Addresses", "Network Names"]
};

// Flatten columns for "Select All"
const ALL_COLUMNS = Object.values(AVAILABLE_COLUMNS).flat();

const VMExportModal: React.FC<VMExportModalProps> = ({ visible, onCancel, prismElementId }) => {
    const [selectedColumns, setSelectedColumns] = useState<string[]>(["Name", "Power State", "vCPUs", "Memory (MB)", "IP Addresses", "Host Name"]);
    const [networkSeparator, setNetworkSeparator] = useState<string>(", ");
    const [exportFormat, setExportFormat] = useState<string>("excel");
    const [exporting, setExporting] = useState(false);

    const handleColumnChange = (checkedValues: any) => {
        setSelectedColumns(checkedValues);
    };

    const handleSelectAll = (e: any) => {
        if (e.target.checked) {
            setSelectedColumns(ALL_COLUMNS);
        } else {
            setSelectedColumns([]);
        }
    };

    const handleExport = async () => {
        if (selectedColumns.length === 0) {
            message.warning("Please select at least one column.");
            return;
        }

        setExporting(true);
        try {
            // If "split" is selected, send "split". Otherwise send the separator string.
            const separator = networkSeparator === "split" ? "split" : ", ";
            const response = await prismService.exportVMsCustom(prismElementId, selectedColumns, separator, exportFormat);

            const extension = exportFormat === "json" ? "json" : "xlsx";
            saveAs(response.data, `vms-export-${prismElementId}.${extension}`);

            message.success("Export successful!");
            onCancel();
        } catch (error) {
            console.error("Export failed", error);
            message.error("Failed to export VMs.");
        } finally {
            setExporting(false);
        }
    };

    return (
        <Modal
            title="Export Virtual Machines"
            open={visible}
            onCancel={onCancel}
            footer={[
                <Button key="cancel" onClick={onCancel}>Cancel</Button>,
                <Button
                    key="export"
                    type="primary"
                    icon={<DownloadOutlined />}
                    loading={exporting}
                    onClick={handleExport}
                >
                    Export {exportFormat === "json" ? "JSON" : "Excel"}
                </Button>
            ]}
            width={600}
        >
            <div style={{ marginBottom: 16 }}>
                <Text strong style={{ display: 'block', marginBottom: 8 }}>Export Format</Text>
                <Radio.Group onChange={(e) => setExportFormat(e.target.value)} value={exportFormat}>
                    <Space direction="horizontal">
                        <Radio value="excel">Excel (.xlsx)</Radio>
                        <Radio value="json">JSON (.json)</Radio>
                    </Space>
                </Radio.Group>
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <div style={{ marginBottom: 16 }}>
                <Checkbox
                    indeterminate={selectedColumns.length > 0 && selectedColumns.length < ALL_COLUMNS.length}
                    onChange={handleSelectAll}
                    checked={selectedColumns.length === ALL_COLUMNS.length}
                >
                    Select All
                </Checkbox>
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <Checkbox.Group style={{ width: '100%' }} value={selectedColumns} onChange={handleColumnChange}>
                {Object.entries(AVAILABLE_COLUMNS).map(([category, columns]) => (
                    <div key={category} style={{ marginBottom: 16 }}>
                        <Text strong style={{ display: 'block', marginBottom: 8 }}>{category}</Text>
                        <Row gutter={[8, 8]}>
                            {columns.map(col => (
                                <Col span={12} key={col}>
                                    <Checkbox value={col}>{col}</Checkbox>
                                </Col>
                            ))}
                        </Row>
                    </div>
                ))}
            </Checkbox.Group>

            {exportFormat !== "json" && (
                <>
                    <Divider style={{ margin: '12px 0' }} />
                    <div style={{ marginBottom: 16 }}>
                        <Text strong style={{ display: 'block', marginBottom: 8 }}>Network Information Format</Text>
                        <Radio.Group onChange={(e) => setNetworkSeparator(e.target.value)} value={networkSeparator}>
                            <Space direction="horizontal">
                                <Radio value=", ">Comma separated</Radio>
                                <Radio value="split">Separate Rows (One row per NIC)</Radio>
                            </Space>
                        </Radio.Group>
                    </div>
                </>
            )}
        </Modal>
    );
};

export default VMExportModal;
