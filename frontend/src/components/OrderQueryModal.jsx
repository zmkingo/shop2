import { useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Collapse,
  Drawer,
  Empty,
  Form,
  Input,
  Segmented,
  Skeleton,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import {
  CopyOutlined,
  SearchOutlined,
  ShoppingOutlined,
  SnippetsOutlined,
  UserOutlined,
} from '@ant-design/icons';
import api from '../api';
import useDrawerBackClose from '../hooks/useDrawerBackClose';

const { Paragraph, Text } = Typography;

export default function OrderQueryModal({ open, onClose }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [queried, setQueried] = useState(false);
  const [mode, setMode] = useState('order');

  const handleClose = () => {
    onClose();
    form.resetFields();
    setOrders([]);
    setQueried(false);
    setMode('order');
  };
  const closeDrawer = useDrawerBackClose(open, handleClose, 'order-query');

  const summary = useMemo(() => {
    const orderCount = orders.length;
    const cardCount = orders.reduce((acc, o) => acc + (o.cards?.length || 0), 0);
    const amount = orders.reduce((acc, o) => acc + Number(o.totalAmount || 0), 0);
    return { orderCount, cardCount, amount };
  }, [orders]);

  const allCardsText = useMemo(
    () => orders.flatMap((o) => o.cards || []).join('\n'),
    [orders],
  );

  const copyText = async (text, msg) => {
    await navigator.clipboard.writeText(text);
    message.success(msg);
  };

  const handleQuery = async () => {
    const values = await form.validateFields();
    const outTradeNo = String(values.outTradeNo || '').trim();
    const contact = String(values.contact || '').trim();

    if (mode === 'order' && !outTradeNo) {
      message.warning('请输入订单号');
      return;
    }
    if (mode === 'contact' && !contact) {
      message.warning('请输入联系方式');
      return;
    }

    setLoading(true);
    try {
      const res = await api.get('/orders/query', {
        params: {
          outTradeNo: mode === 'order' ? outTradeNo : undefined,
          contact: mode === 'contact' ? contact : undefined,
        },
      });
      setOrders(res.data.data || []);
      setQueried(true);
    } catch (err) {
      message.error(err.response?.data?.message || '查询失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Drawer
      open={open}
      title="订单查询"
      width={980}
      placement="right"
      onClose={closeDrawer}
      destroyOnClose={false}
      forceRender
      extra={
        <Space>
          {summary.cardCount > 0 ? (
            <Button icon={<CopyOutlined />} onClick={() => copyText(allCardsText, '已复制全部卡密')}>
              复制全部卡密
            </Button>
          ) : null}
          <Button type="primary" icon={<SearchOutlined />} loading={loading} onClick={handleQuery}>
            查询
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Card className="surface-card" size="small">
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { label: '按订单号查询', value: 'order', icon: <SnippetsOutlined /> },
                { label: '按联系方式查询', value: 'contact', icon: <UserOutlined /> },
              ]}
            />

            <Form form={form} layout="vertical">
              {mode === 'order' ? (
                <Form.Item
                  label="订单号"
                  name="outTradeNo"
                  rules={[{ required: true, message: '请输入订单号' }]}
                >
                  <Input placeholder="例如：20260219175853112584" allowClear autoComplete="off" inputMode="numeric" />
                </Form.Item>
              ) : (
                <Form.Item
                  label="联系方式（邮箱/手机号）"
                  name="contact"
                  rules={[{ required: true, message: '请输入联系方式' }]}
                >
                  <Input placeholder="例如：demo@example.com / 138xxxx" allowClear autoComplete="email" inputMode="email" />
                </Form.Item>
              )}
            </Form>
          </Space>
        </Card>

        {!queried ? (
          <Card className="surface-card">
            <Empty description="请输入查询条件后开始查询" />
          </Card>
        ) : loading ? (
          <Card className="surface-card">
            <Skeleton active paragraph={{ rows: 6 }} />
          </Card>
        ) : orders.length === 0 ? (
          <Card className="surface-card">
            <Empty description="未查询到已完成订单" />
          </Card>
        ) : (
          <>
            <Space style={{ width: '100%' }} wrap>
              <Card className="surface-card" size="small" style={{ minWidth: 180 }}>
                <Statistic title="订单数" value={summary.orderCount} />
              </Card>
              <Card className="surface-card" size="small" style={{ minWidth: 180 }}>
                <Statistic title="卡密总数" value={summary.cardCount} />
              </Card>
              <Card className="surface-card" size="small" style={{ minWidth: 180 }}>
                <Statistic title="合计金额" prefix="¥" value={summary.amount} precision={2} />
              </Card>
            </Space>

            <Collapse
              size="large"
              items={orders.map((order) => ({
                key: order.outTradeNo,
                label: (
                  <Space wrap>
                    <Tag className="app-tag tag-success">已完成</Tag>
                    <Text strong>{order.outTradeNo}</Text>
                    <Text type="secondary">{order.payMethod}</Text>
                    <Text type="secondary">购买 {order.quantity} 件</Text>
                    <Text type="secondary">¥{Number(order.totalAmount).toFixed(2)}</Text>
                  </Space>
                ),
                children: (
                  <Space direction="vertical" size={12} style={{ width: '100%' }}>
                    <Space wrap>
                      <Text type="secondary">联系方式：{order.contact}</Text>
                      <Text type="secondary">支付时间：{order.paidAt || '-'}</Text>
                    </Space>

                    <Button
                      icon={<CopyOutlined />}
                      onClick={() => copyText((order.cards || []).join('\n'), `订单 ${order.outTradeNo} 卡密已复制`)}
                      disabled={(order.cards || []).length === 0}
                    >
                      复制该订单全部卡密
                    </Button>

                    {(order.cards || []).length === 0 ? (
                      <Text type="secondary">暂无卡密</Text>
                    ) : (
                      <Space direction="vertical" size={6} style={{ width: '100%' }}>
                        {order.cards.map((card, idx) => (
                          <Card className="surface-card" key={`${order.outTradeNo}-${idx}`} size="small" bodyStyle={{ padding: '10px 12px' }}>
                            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                              <Space>
                                <ShoppingOutlined />
                                <Text code>{card}</Text>
                              </Space>
                              <Button size="small" icon={<CopyOutlined />} onClick={() => copyText(card, '卡密已复制')}>
                                复制
                              </Button>
                            </Space>
                          </Card>
                        ))}
                      </Space>
                    )}
                  </Space>
                ),
              }))}
            />
          </>
        )}
      </Space>
    </Drawer>
  );
}
