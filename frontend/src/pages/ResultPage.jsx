import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  App,
  Button,
  Card,
  Empty,
  Layout,
  List,
  Result,
  Skeleton,
  Space,
  Tag,
  Typography,
} from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, CopyOutlined } from '@ant-design/icons';
import api from '../api';

const { Content } = Layout;
const { Paragraph, Text } = Typography;

export default function ResultPage() {
  const { message } = App.useApp();
  const { outTradeNo: outTradeNoInPath } = useParams();
  const [searchParams] = useSearchParams();
  const outTradeNo = outTradeNoInPath || searchParams.get('out_trade_no') || '';
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const tryProcessReturnPayload = async () => {
      const sign = searchParams.get('sign');
      const pid = searchParams.get('pid');
      if (!sign || !pid) return;

      try {
        const params = Object.fromEntries(searchParams.entries());
        await api.get('/payments/notify', { params });
      } catch {
        // ignore
      }
    };

    const load = async () => {
      if (!outTradeNo) return;
      setLoading(true);
      try {
        const res = await api.get(`/orders/${outTradeNo}/status`);
        setOrder(res.data.data);
      } catch (err) {
        message.error(err.response?.data?.message || '订单获取失败');
      } finally {
        setLoading(false);
      }
    };

    (async () => {
      await tryProcessReturnPayload();
      await load();
    })();
  }, [outTradeNo, searchParams, message]);

  const copyCard = async (text) => {
    await navigator.clipboard.writeText(text);
    message.success('已复制');
  };

  const done = order?.status === 1;

  return (
    <Layout className="page-shell" style={{ minHeight: '100vh', background: 'transparent' }}>
      <Content className="content-shell" style={{ maxWidth: 980, padding: '24px 16px 40px' }}>
        <Card className="surface-card">
          <Result
            status={done ? 'success' : 'info'}
            icon={done ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
            title="发卡结果"
            subTitle={`订单号：${outTradeNo || '未获取到订单号'}`}
            extra={
              <Tag className={`app-tag ${done ? 'tag-success' : 'tag-unsold'}`}>{done ? '已完成' : '处理中'}</Tag>
            }
          />

          {loading ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : (order?.cards || []).length === 0 ? (
            <Empty description="暂无可展示卡密" />
          ) : (
            <List
              dataSource={order.cards}
              renderItem={(card, idx) => (
                <List.Item
                  actions={[
                    <Button key={`copy-${idx}`} icon={<CopyOutlined />} onClick={() => copyCard(card)}>
                      一键复制
                    </Button>,
                  ]}
                >
                  <Space direction="vertical" size={0}>
                    <Text type="secondary">卡密 {idx + 1}</Text>
                    <Paragraph copyable={{ text: card }} style={{ margin: 0 }}>
                      {card}
                    </Paragraph>
                  </Space>
                </List.Item>
              )}
            />
          )}
        </Card>
      </Content>
    </Layout>
  );
}
