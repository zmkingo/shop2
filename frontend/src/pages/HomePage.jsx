import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  App,
  Badge,
  Button,
  Card,
  Carousel,
  Layout,
  Space,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { FileSearchOutlined, SettingOutlined, ShoppingOutlined, TagsOutlined } from '@ant-design/icons';
import api from '../api';
import OrderModal from '../components/OrderModal';
import OrderQueryModal from '../components/OrderQueryModal';

const { Content } = Layout;
const { Title, Paragraph, Text } = Typography;

const bannerItems = [
  {
    title: '支付即发卡，秒级到账',
    desc: '覆盖游戏点卡、会员服务与数字权益，稳定库存，全天候自动交付。',
    image:
      'https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: '海量库存，实时更新',
    desc: '支持多分类商品切换，库存实时展示，避免无效下单。',
    image:
      'https://images.unsplash.com/photo-1557821552-17105176677c?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: '自动化发卡，稳定可靠',
    desc: '支付回调与事务发卡机制，降低漏单和发货风险。',
    image:
      'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1600&q=80',
  },
];

export default function HomePage() {
  const { message } = App.useApp();
  const [catalog, setCatalog] = useState([]);
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [queryOpen, setQueryOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [cardBodyFullyVisible, setCardBodyFullyVisible] = useState(false);
  const catalogCardRef = useRef(null);
  const catalogScrollRef = useRef(null);
  const navigate = useNavigate();

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const res = await api.get('/catalog');
      const categories = res.data.data || [];
      setCatalog(categories);
      if (categories.length > 0) {
        setActiveCategoryId(categories[0].id);
      }
    } catch (err) {
      message.error(err.response?.data?.message || '加载商品失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    const getBodyRect = () => catalogCardRef.current?.querySelector('.ant-card-body')?.getBoundingClientRect();

    const isBodyFullyVisible = () => {
      const rect = getBodyRect();
      if (!rect) return true;
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    };

    const updateBodyVisible = () => {
      setCardBodyFullyVisible(isBodyFullyVisible());
    };

    const scrollEl = catalogScrollRef.current;
    if (!scrollEl) return;

    const onWheel = (e) => {
      if (!isBodyFullyVisible()) {
        e.preventDefault();
        window.scrollBy({ top: e.deltaY, behavior: 'auto' });
      }
    };

    let lastTouchY = 0;
    const onTouchStart = (e) => {
      lastTouchY = e.touches[0]?.clientY ?? 0;
    };

    const onTouchMove = (e) => {
      const currentY = e.touches[0]?.clientY ?? 0;
      const deltaY = lastTouchY - currentY;
      lastTouchY = currentY;
      if (!isBodyFullyVisible()) {
        e.preventDefault();
        window.scrollBy({ top: deltaY, behavior: 'auto' });
      }
    };

    updateBodyVisible();
    window.addEventListener('scroll', updateBodyVisible, { passive: true });
    window.addEventListener('resize', updateBodyVisible);
    scrollEl.addEventListener('wheel', onWheel, { passive: false });
    scrollEl.addEventListener('touchstart', onTouchStart, { passive: true });
    scrollEl.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      window.removeEventListener('scroll', updateBodyVisible);
      window.removeEventListener('resize', updateBodyVisible);
      scrollEl.removeEventListener('wheel', onWheel);
      scrollEl.removeEventListener('touchstart', onTouchStart);
      scrollEl.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const activeCategory = useMemo(
    () => catalog.find((item) => item.id === activeCategoryId) || catalog[0] || null,
    [catalog, activeCategoryId],
  );

  const createOrder = async ({ contact, quantity, payMethod }) => {
    if (!contact) {
      message.warning('请输入联系方式');
      return;
    }

    setSubmitLoading(true);
    try {
      const res = await api.post('/orders', {
        productId: selected.id,
        quantity,
        contact,
        payMethod,
      });
      setSelected(null);
      const { outTradeNo, payUrl } = res.data.data;
      navigate(`/paying/${outTradeNo}?payUrl=${encodeURIComponent(payUrl)}`);
    } catch (err) {
      message.error(err.response?.data?.message || '下单失败');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <Layout className="page-shell" style={{ minHeight: '100vh', background: 'transparent' }}>
      <Content className="content-shell" style={{ padding: '20px 16px 12px' }}>
        <Space align="start" style={{ justifyContent: 'space-between', width: '100%' }} wrap>
          <Space direction="vertical" size={8}>
            <Title level={2} style={{ margin: 0 }}>
              自动发卡商城
            </Title>
            <Paragraph style={{ margin: 0, color: '#64748b' }}>
              按分类选购，付款成功后自动发卡。
            </Paragraph>
          </Space>
          <Space>
            <Button icon={<FileSearchOutlined />} onClick={() => setQueryOpen(true)}>
              查询订单
            </Button>
            <Button icon={<SettingOutlined />} onClick={() => navigate('/admin')}>
              后台管理
            </Button>
          </Space>
        </Space>

        <Card
          className="surface-card"
          style={{ marginTop: 18, overflow: 'hidden' }}
          bodyStyle={{ padding: 0 }}
          styles={{ body: { padding: 0 } }}
        >
          <Carousel autoplay>
            {bannerItems.map((item) => (
              <div key={item.title}>
                <div
                  style={{
                    height: 280,
                    backgroundImage: `linear-gradient(90deg, rgba(15,23,42,.78), rgba(15,23,42,.28)), url(${item.image})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    color: '#fff',
                    padding: 28,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: 'rgba(255,255,255,.85)', letterSpacing: 2 }}>AUTO DELIVERY</Text>
                  <Title level={2} style={{ color: '#fff', margin: '10px 0 8px' }}>
                    {item.title}
                  </Title>
                  <Paragraph style={{ color: 'rgba(255,255,255,.9)', margin: 0, maxWidth: 680 }}>
                    {item.desc}
                  </Paragraph>
                </div>
              </div>
            ))}
          </Carousel>
        </Card>

        <Card ref={catalogCardRef} className="surface-card catalog-panel-card" style={{ marginTop: 18 }} loading={loading}>
          <div className="catalog-panel-header">
            <Tabs
              activeKey={String(activeCategory?.id || '')}
              onChange={(key) => setActiveCategoryId(Number(key))}
              items={catalog.map((c) => ({ key: String(c.id), label: c.name }))}
            />
          </div>

          <div
            ref={catalogScrollRef}
            className={`catalog-panel-scroll ${cardBodyFullyVisible ? '' : 'catalog-panel-scroll-locked'}`}
          >
            {(activeCategory?.products || []).length === 0 ? (
              <Card className="surface-card">
                <Text type="secondary">当前分类暂无在售商品</Text>
              </Card>
            ) : (
              <div className="catalog-grid">
                {(activeCategory?.products || []).map((product) => (
                  <Card key={product.id} hoverable className="surface-card motion-card catalog-product-card" styles={{ body: { padding: 18 } }}>
                    <div className="catalog-product-image-wrap">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="catalog-product-image" />
                      ) : (
                        <div className="catalog-product-image-placeholder">
                          <TagsOutlined />
                          <Text type="secondary">暂无图片</Text>
                        </div>
                      )}
                    </div>

                    <div className="catalog-product-top">
                      <Space>
                        <TagsOutlined />
                        <Text strong>{product.name}</Text>
                      </Space>
                      <Badge count={`库存 ${product.stock}`} color={product.stock > 0 ? '#10b981' : '#f59e0b'} />
                    </div>

                    <Paragraph className="catalog-product-desc" ellipsis={{ rows: 2 }}>
                      {product.description || '自动发卡，支付成功后即时交付'}
                    </Paragraph>
                    <div className="catalog-product-bottom">
                      <Title level={3} style={{ margin: 0 }}>
                        ¥{product.price.toFixed(2)}
                      </Title>
                      <Space wrap>
                        {product.tag ? <Tag className="app-tag tag-brand">{product.tag}</Tag> : null}
                        <Tag className={`app-tag ${product.stock > 0 ? 'tag-success' : 'tag-warning'}`}>
                          {product.stock > 0 ? '可售' : '缺货'}
                        </Tag>
                      </Space>
                    </div>
                    <Button
                      type="primary"
                      icon={<ShoppingOutlined />}
                      disabled={product.stock <= 0}
                      onClick={() => setSelected(product)}
                      block
                    >
                      {product.stock > 0 ? '立即购买' : '缺货'}
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </Card>

        <OrderModal
          product={selected}
          onClose={() => setSelected(null)}
          onSubmit={createOrder}
          loading={submitLoading}
        />
        <OrderQueryModal open={queryOpen} onClose={() => setQueryOpen(false)} />
      </Content>
    </Layout>
  );
}
