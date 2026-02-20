import { useEffect } from 'react';
import { Button, Drawer, Form, Input, InputNumber, Select, Space, Typography } from 'antd';
import useDrawerBackClose from '../hooks/useDrawerBackClose';

const payMethods = [
  { label: '支付宝', value: 'alipay' },
  { label: '微信', value: 'wxpay' },
  { label: 'QQ钱包', value: 'qqpay' },
];

export default function OrderModal({ product, onClose, onSubmit, loading }) {
  const [form] = Form.useForm();
  const open = Boolean(product);
  const closeDrawer = useDrawerBackClose(open, onClose, 'order-modal');

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        contact: '',
        quantity: 1,
        payMethod: payMethods[0].value,
      });
    }
  }, [open, form]);

  const handleOk = async () => {
    const values = await form.validateFields();
    await onSubmit({
      contact: String(values.contact || '').trim(),
      quantity: Number(values.quantity),
      payMethod: values.payMethod,
    });
  };

  return (
    <Drawer
      open={open}
      onClose={closeDrawer}
      closeIcon
      maskClosable
      keyboard
      destroyOnClose={false}
      forceRender
      title={product ? `购买 ${product.name}` : '购买'}
      width={460}
      placement="right"
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Typography.Text type="secondary">库存: {product?.stock ?? 0}</Typography.Text>

        <Form form={form} layout="vertical" initialValues={{ quantity: 1, payMethod: payMethods[0].value }}>
          <Form.Item
            label="联系方式（邮箱/手机号）"
            name="contact"
            rules={[{ required: true, message: '请输入联系方式' }]}
          >
            <Input
              placeholder="请输入联系方式"
              autoComplete="email"
              inputMode="email"
            />
          </Form.Item>

          <Form.Item
            label="购买数量"
            name="quantity"
            rules={[{ required: true, message: '请输入购买数量' }]}
          >
            <InputNumber min={1} max={Math.max(product?.stock || 1, 1)} style={{ width: '100%' }} inputMode="numeric" />
          </Form.Item>

          <Form.Item label="支付方式" name="payMethod" rules={[{ required: true, message: '请选择支付方式' }]}> 
            <Select options={payMethods} />
          </Form.Item>
        </Form>

        <Button type="primary" block size="large" loading={loading} onClick={handleOk}>
          提交并去支付
        </Button>
      </Space>
    </Drawer>
  );
}
