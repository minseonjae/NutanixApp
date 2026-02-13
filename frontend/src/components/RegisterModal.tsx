import React, { useState } from 'react';
import { Modal, Form, Input, InputNumber, message } from 'antd';
import { prismService } from '../services/api';

interface RegisterModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

const RegisterModal: React.FC<RegisterModalProps> = ({ visible, onCancel, onSuccess }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      await prismService.registerPrismElement(values);
      message.success('Prism Element registered successfully');
      form.resetFields();
      onSuccess();
    } catch (error) {
      console.error(error);
      message.error('Failed to register Prism Element');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="Register Prism Element"
      open={visible}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
    >
      <Form form={form} layout="vertical" initialValues={{ port: 9440 }}>
        <Form.Item
          name="address"
          label="Address (IP or FQDN)"
          rules={[{ required: true, message: 'Please input the address!' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="port"
          label="Port"
          rules={[{ required: true, message: 'Please input the port!' }]}
        >
          <InputNumber min={1} max={65535} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true, message: 'Please input the username!' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          rules={[{ required: true, message: 'Please input the password!' }]}
        >
          <Input.Password />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default RegisterModal;
