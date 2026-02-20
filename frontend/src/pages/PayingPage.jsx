import { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { App, Button, Card, Layout, Result, Space, Typography } from 'antd';
import { CreditCardOutlined, LoadingOutlined } from '@ant-design/icons';
import api from '../api';

const { Content } = Layout;
const { Paragraph } = Typography;

export default function PayingPage() {
  const { message } = App.useApp();
  const { outTradeNo } = useParams();
  const [searchParams] = useSearchParams();
  const payUrl = searchParams.get('payUrl');
  const navigate = useNavigate();

  useEffect(() => {
    if (payUrl) {
      const timer = setTimeout(() => {
        window.location.href = payUrl;
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [payUrl]);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await api.get(`/orders/${outTradeNo}/status`);
        if (res.data.data?.status === 1) {
          clearInterval(timer);
          message.success('支付成功，正在展示卡密');
          navigate(`/result/${outTradeNo}`);
        }
      } catch {
        // ignore polling errors
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [outTradeNo, navigate, message]);

  return (
    <Layout className="page-shell" style={{ minHeight: '100vh', background: 'transparent' }}>
      <Content style={{ display: 'grid', placeItems: 'center', padding: 16 }}>
        <Card className="surface-card" style={{ maxWidth: 680, width: '100%' }}>
          <Result
            icon={<LoadingOutlined />}
            title="正在等待支付结果"
            subTitle={`订单号：${outTradeNo}`}
            extra={
              <Space direction="vertical" style={{ width: '100%' }}>
                <Paragraph style={{ marginBottom: 0, color: '#64748b' }}>
                  即将跳转支付页面，系统每 3 秒自动查询一次支付状态。
                </Paragraph>
                {payUrl ? (
                  <Button type="primary" icon={<CreditCardOutlined />} href={payUrl}>
                    未自动跳转？点此支付
                  </Button>
                ) : null}
              </Space>
            }
          />
        </Card>
      </Content>
    </Layout>
  );
}
