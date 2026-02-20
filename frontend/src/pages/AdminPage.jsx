import { useEffect, useMemo, useState } from 'react';
import {
  App,
  Breadcrumb,
  Button,
  Collapse,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Tag,
  Typography,
  Upload,
} from 'antd';
import {
  AppstoreOutlined,
  BarsOutlined,
  ClockCircleOutlined,
  DashboardOutlined,
  DeleteOutlined,
  InboxOutlined,
  MoneyCollectOutlined,
  OrderedListOutlined,
  PlusOutlined,
  ReloadOutlined,
  ShopOutlined,
  TagsOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { PageContainer, ProCard, ProLayout, ProTable } from '@ant-design/pro-components';
import api from '../api';

const { Text, Title } = Typography;

const STATUS_OPTIONS = [
  { label: '待支付', value: 0 },
  { label: '已完成', value: 1 },
  { label: '已关闭', value: 2 },
];

const ORDER_STATUS_BY_MENU = {
  '/orders/all': undefined,
  '/orders/pending': 0,
  '/orders/paid': 1,
  '/orders/closed': 2,
};

const MENU_SECTION_META = {
  '/products': {
    title: '商品与分类',
    group: '商品中心',
    description: '管理商品基础信息、分类关系、库存和上架状态。',
  },
  '/cards': {
    title: '卡密库存',
    group: '库存中心',
    description: '批量导入并按分类与商品维度查看卡密消耗情况。',
  },
  '/orders': {
    title: '订单管理',
    group: '订单中心',
    description: '按订单状态快速筛选，定位问题订单并复核支付信息。',
  },
  '/orders/all': {
    title: '全部订单',
    group: '订单中心',
    description: '查看全量订单并按订单号、联系方式和状态检索。',
  },
  '/orders/pending': {
    title: '待支付订单',
    group: '订单中心',
    description: '聚焦未支付订单，便于跟进支付转化和异常定位。',
  },
  '/orders/paid': {
    title: '已完成订单',
    group: '订单中心',
    description: '查看已完成订单和支付方式分布，便于运营复盘。',
  },
  '/orders/closed': {
    title: '已关闭订单',
    group: '订单中心',
    description: '聚焦关闭订单，便于排查关闭原因与售后处理。',
  },
};

function formatDateTime(value) {
  if (!value) return '尚未刷新';
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(value);
}

function TagPill({ type, children }) {
  const classMap = {
    total: 'tag-total',
    unsold: 'tag-unsold',
    sold: 'tag-sold',
    success: 'tag-success',
    warning: 'tag-warning',
    neutral: 'tag-neutral',
    brand: 'tag-brand',
  };
  return <Tag className={`app-tag ${classMap[type] || 'tag-neutral'}`}>{children}</Tag>;
}

export default function AdminPage() {
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;

  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cards, setCards] = useState([]);
  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [activeMenuKey, setActiveMenuKey] = useState('/products');
  const [lastLoadedAt, setLastLoadedAt] = useState(null);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [currentProductCategoryId, setCurrentProductCategoryId] = useState();
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [catForm] = Form.useForm();
  const [productForm] = Form.useForm();
  const [cardImportForm] = Form.useForm();
  const [orderFilterForm] = Form.useForm();

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories],
  );

  const currentCategory = useMemo(
    () => categories.find((c) => Number(c.id) === Number(currentProductCategoryId)),
    [categories, currentProductCategoryId],
  );

  const productRows = useMemo(() => {
    if (!currentProductCategoryId) return products;
    return products.filter((p) => Number(p.category_id) === Number(currentProductCategoryId));
  }, [products, currentProductCategoryId]);

  const cardsGroupedByCategory = useMemo(() => {
    const catMap = new Map();
    for (const card of cards) {
      const categoryId = Number(card.category_id || 0);
      const categoryName = card.category_name || '未分类';
      if (!catMap.has(categoryId)) {
        catMap.set(categoryId, {
          categoryId,
          categoryName,
          total: 0,
          unsold: 0,
          sold: 0,
          products: new Map(),
        });
      }
      const catGroup = catMap.get(categoryId);
      catGroup.total += 1;
      if (Number(card.status) === 0) catGroup.unsold += 1;
      if (Number(card.status) === 1) catGroup.sold += 1;

      const productKey = `${card.product_id}-${card.product_name || '未命名商品'}`;
      if (!catGroup.products.has(productKey)) {
        catGroup.products.set(productKey, {
          productId: card.product_id,
          productName: card.product_name || '未命名商品',
          total: 0,
          unsold: 0,
          sold: 0,
          rows: [],
        });
      }
      const prodGroup = catGroup.products.get(productKey);
      prodGroup.total += 1;
      if (Number(card.status) === 0) prodGroup.unsold += 1;
      if (Number(card.status) === 1) prodGroup.sold += 1;
      prodGroup.rows.push(card);
    }

    return Array.from(catMap.values())
      .sort((a, b) => a.categoryId - b.categoryId)
      .map((cat) => ({
        ...cat,
        products: Array.from(cat.products.values()).sort((a, b) => Number(a.productId) - Number(b.productId)),
      }));
  }, [cards]);

  const activeSectionMeta = useMemo(() => {
    if (activeMenuKey.startsWith('/orders')) {
      return MENU_SECTION_META[activeMenuKey] || MENU_SECTION_META['/orders'];
    }
    return MENU_SECTION_META[activeMenuKey] || MENU_SECTION_META['/products'];
  }, [activeMenuKey]);

  const breadcrumbItems = useMemo(
    () => [{ title: '后台管理' }, { title: activeSectionMeta.group }, { title: activeSectionMeta.title }],
    [activeSectionMeta],
  );

  const kpiStats = useMemo(
    () => [
      { key: 'categories', label: '分类数', value: overview?.categories || 0, tone: 'slate', icon: <TagsOutlined /> },
      { key: 'products', label: '商品数', value: overview?.products || 0, tone: 'blue', icon: <ShopOutlined /> },
      { key: 'cards', label: '待售卡密', value: overview?.availableCards || 0, tone: 'green', icon: <DashboardOutlined /> },
      {
        key: 'sales',
        label: '累计销售额',
        value: `¥${Number(overview?.totalSales || 0).toFixed(2)}`,
        tone: 'amber',
        icon: <MoneyCollectOutlined />,
      },
    ],
    [overview],
  );

  const loadOverview = async () => {
    const res = await api.get('/admin/overview');
    setOverview(res.data.data);
  };

  const loadCategories = async () => {
    const res = await api.get('/admin/categories');
    const list = res.data.data || [];
    setCategories(list);
    if (!currentProductCategoryId && list.length > 0) {
      setCurrentProductCategoryId(list[0].id);
    }
  };

  const loadProducts = async () => {
    const res = await api.get('/admin/products');
    setProducts(res.data.data || []);
  };

  const loadCards = async () => {
    const res = await api.get('/admin/cards');
    setCards(res.data.data || []);
  };

  const loadOrders = async (query = {}) => {
    const res = await api.get('/admin/orders', { params: query });
    setOrders(res.data.data || []);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      await Promise.all([loadOverview(), loadCategories(), loadProducts(), loadCards(), loadOrders()]);
      setLastLoadedAt(new Date());
    } catch (err) {
      message.error(err.response?.data?.message || '加载管理数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // Intentionally initialize dashboard data only once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setSelectedProductIds([]);
  }, [currentProductCategoryId]);

  useEffect(() => {
    if (!activeMenuKey.startsWith('/orders')) return;
    const status = ORDER_STATUS_BY_MENU[activeMenuKey];
    orderFilterForm.setFieldsValue({ status });
    loadOrders(status === undefined ? {} : { status });
  }, [activeMenuKey, orderFilterForm]);

  const openCreateCategory = () => {
    setEditingCategory(null);
    catForm.setFieldsValue({ name: '', sort: 0 });
    setCatModalOpen(true);
  };

  const openEditCategory = (row) => {
    setEditingCategory(row);
    catForm.setFieldsValue({ name: row.name, sort: row.sort || 0 });
    setCatModalOpen(true);
  };

  const submitCategory = async () => {
    const values = await catForm.validateFields();
    try {
      if (editingCategory) {
        await api.put(`/admin/categories/${editingCategory.id}`, values);
        message.success('分类更新成功');
      } else {
        await api.post('/admin/categories', values);
        message.success('分类创建成功');
      }
      setCatModalOpen(false);
      await Promise.all([loadCategories(), loadProducts(), loadOverview()]);
    } catch (err) {
      message.error(err.response?.data?.message || '分类保存失败');
    }
  };

  const removeCategory = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      message.success('分类删除成功');
      if (Number(currentProductCategoryId) === Number(id)) {
        setCurrentProductCategoryId(undefined);
      }
      await Promise.all([loadCategories(), loadProducts(), loadOverview()]);
    } catch (err) {
      message.error(err.response?.data?.message || '分类删除失败');
    }
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    productForm.setFieldsValue({
      categoryId: currentProductCategoryId || categoryOptions[0]?.value,
      name: '',
      tag: '',
      imageUrl: '',
      description: '',
      sort: 0,
      price: 1,
      stock: 0,
      status: 1,
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (row) => {
    setEditingProduct(row);
    productForm.setFieldsValue({
      categoryId: row.category_id,
      name: row.name,
      tag: row.tag || '',
      imageUrl: row.image_url || '',
      description: row.description,
      sort: row.sort ?? 0,
      price: Number(row.price || 0),
      stock: Number(row.stock || 0),
      status: Number(row.status),
    });
    setProductModalOpen(true);
  };

  const submitProduct = async () => {
    const values = await productForm.validateFields();
    try {
      if (editingProduct) {
        await api.put(`/admin/products/${editingProduct.id}`, values);
        message.success('商品更新成功');
      } else {
        await api.post('/admin/products', values);
        message.success('商品创建成功');
      }
      setProductModalOpen(false);
      setSelectedProductIds([]);
      await Promise.all([loadProducts(), loadOverview()]);
    } catch (err) {
      message.error(err.response?.data?.message || '商品保存失败');
    }
  };

  const batchDeleteProducts = async () => {
    if (selectedProductIds.length === 0) {
      message.warning('请先选择商品');
      return;
    }
    try {
      const res = await api.delete('/admin/products', {
        data: { ids: selectedProductIds },
      });
      const data = res.data?.data || {};
      setSelectedProductIds([]);
      await Promise.all([loadProducts(), loadCards(), loadOrders(), loadOverview()]);
      message.success(
        `已删除 ${data.deleted ?? 0} 个商品，卡密 ${data.deletedCards ?? 0} 条，订单 ${data.deletedOrders ?? 0} 条`,
      );
    } catch (err) {
      message.error(err.response?.data?.message || '批量删除失败');
    }
  };

  const importCards = async () => {
    const values = await cardImportForm.validateFields();
    try {
      const res = await api.post('/admin/cards/import', values);
      const stat = res.data?.data || {};
      message.success(
        `导入成功：提交 ${stat.submitted ?? 0} 条，去重后 ${stat.unique ?? 0} 条，实际导入 ${stat.imported ?? 0} 条`,
      );
      if ((stat.duplicatedInPayload || 0) > 0) {
        message.info(`检测到 ${stat.duplicatedInPayload} 条重复卡密（本次提交内），已自动去重`);
      }
      cardImportForm.resetFields();
      await Promise.all([loadCards(), loadProducts(), loadOverview()]);
    } catch (err) {
      message.error(err.response?.data?.message || '卡密导入失败');
    }
  };

  const uploadImage = async ({ file, onSuccess, onError }) => {
    const formData = new FormData();
    formData.append('file', file);
    setImageUploading(true);
    try {
      const res = await api.post('/admin/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.url;
      if (url) {
        productForm.setFieldValue('imageUrl', url);
      }
      onSuccess?.(res.data, file);
      message.success('图片上传成功');
    } catch (err) {
      onError?.(err);
      message.error(err.response?.data?.message || '图片上传失败');
    } finally {
      setImageUploading(false);
    }
  };

  const queryOrders = async () => {
    const values = orderFilterForm.getFieldsValue();
    const query = Object.entries(values).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        acc[key] = value;
      }
      return acc;
    }, {});
    try {
      await loadOrders(query);
    } catch (err) {
      message.error(err.response?.data?.message || '订单查询失败');
    }
  };

  const resetOrders = async () => {
    const status = ORDER_STATUS_BY_MENU[activeMenuKey];
    orderFilterForm.setFieldsValue({
      outTradeNo: undefined,
      contact: undefined,
      status,
    });
    try {
      await loadOrders(status === undefined ? {} : { status });
    } catch (err) {
      message.error(err.response?.data?.message || '订单重置失败');
    }
  };

  const handleMenuSelect = (path) => {
    if (!path) return;
    setActiveMenuKey(path);
  };

  const handleMenuKeyDown = (event, path) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleMenuSelect(path);
    }
  };

  const productColumns = [
    { title: 'ID', dataIndex: 'id', width: 76, fixed: 'left' },
    {
      title: '图片',
      dataIndex: 'image_url',
      width: 92,
      render: (_, row) =>
        row.image_url ? (
          <img
            src={row.image_url}
            alt="商品图"
            style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', border: '1px solid #dbe3ef' }}
          />
        ) : (
          <TagPill type="neutral">无图</TagPill>
        ),
    },
    { title: '商品名', dataIndex: 'name', width: 220 },
    {
      title: '标签',
      dataIndex: 'tag',
      width: 120,
      render: (_, row) => (row.tag ? <TagPill type="brand">{row.tag}</TagPill> : <TagPill type="neutral">无</TagPill>),
    },
    { title: '分类', dataIndex: 'category_name', width: 140 },
    { title: '权重', dataIndex: 'sort', width: 90 },
    { title: '售价', dataIndex: 'price', width: 110, render: (_, row) => `¥${Number(row.price).toFixed(2)}` },
    { title: '库存', dataIndex: 'stock', width: 90 },
    { title: '待售卡密', dataIndex: 'available_cards', width: 110 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (_, row) => (Number(row.status) === 1 ? <TagPill type="success">上架</TagPill> : <TagPill type="warning">下架</TagPill>),
    },
    {
      title: '操作',
      width: 90,
      fixed: 'right',
      render: (_, row) => (
        <Button size="small" onClick={() => openEditProduct(row)}>
          编辑
        </Button>
      ),
    },
  ];

  const cardsColumns = [
    { title: 'ID', dataIndex: 'id', width: 72 },
    { title: '商品', dataIndex: 'product_name', width: 220 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (_, row) => (Number(row.status) === 0 ? <TagPill type="unsold">未售</TagPill> : <TagPill type="sold">已售</TagPill>),
    },
    { title: '订单号', dataIndex: 'out_trade_no', width: 220 },
    { title: '售出时间', dataIndex: 'sold_at', width: 180 },
    { title: '创建时间', dataIndex: 'created_at', width: 180 },
  ];

  const orderColumns = [
    { title: '订单号', dataIndex: 'out_trade_no', width: 230 },
    { title: '商品', dataIndex: 'product_name', width: 180 },
    { title: '数量', dataIndex: 'buy_quantity', width: 72 },
    { title: '联系方式', dataIndex: 'contact', width: 150 },
    { title: '金额', dataIndex: 'total_amount', width: 104, render: (_, row) => `¥${Number(row.total_amount).toFixed(2)}` },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (_, row) => {
        if (Number(row.status) === 1) return <TagPill type="success">已完成</TagPill>;
        if (Number(row.status) === 2) return <TagPill type="neutral">已关闭</TagPill>;
        return <TagPill type="warning">待支付</TagPill>;
      },
    },
    { title: '支付方式', dataIndex: 'pay_method', width: 100 },
    { title: '创建时间', dataIndex: 'created_at', width: 180 },
  ];

  const menuItems = [
    { path: '/products', name: '商品与分类', icon: <AppstoreOutlined /> },
    { path: '/cards', name: '卡密库存', icon: <BarsOutlined /> },
    {
      path: '/orders',
      name: '订单管理',
      icon: <OrderedListOutlined />,
      children: [
        { path: '/orders/all', name: '全部订单' },
        { path: '/orders/pending', name: '待支付订单' },
        { path: '/orders/paid', name: '已完成订单' },
        { path: '/orders/closed', name: '已关闭订单' },
      ],
    },
  ];

  const renderProductsPanel = () => (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <ProCard title="商品分类与筛选" bordered className="admin-filter-card">
        <div className="admin-filter-toolbar">
          <Space wrap className="admin-filter-actions">
            <Select
              className="admin-category-select"
              placeholder="选择分类查看该分类下商品"
              value={currentProductCategoryId}
              allowClear
              options={categoryOptions}
              onChange={setCurrentProductCategoryId}
              popupClassName="admin-category-select-popup"
            />
            <Button onClick={() => setCurrentProductCategoryId(undefined)}>查看全部</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateCategory}>
              新建分类
            </Button>
            <Button onClick={() => currentCategory && openEditCategory(currentCategory)} disabled={!currentCategory}>
              编辑当前分类
            </Button>
            <Popconfirm
              title="确认删除当前分类？"
              onConfirm={() => currentCategory && removeCategory(currentCategory.id)}
              disabled={!currentCategory}
            >
              <Button danger disabled={!currentCategory}>
                删除当前分类
              </Button>
            </Popconfirm>
          </Space>
          <div className="admin-filter-meta">
            <Text type="secondary">当前分类：{currentCategory?.name || '全部商品'}</Text>
            <Text type="secondary">当前展示：{productRows.length} 件商品</Text>
          </div>
        </div>
      </ProCard>

      {selectedProductIds.length > 0 ? (
        <div className="admin-selection-tip">
          <Space wrap>
            <Text strong>已选择 {selectedProductIds.length} 件商品</Text>
            <Button type="link" onClick={() => setSelectedProductIds([])}>
              清空选择
            </Button>
          </Space>
        </div>
      ) : null}

      <ProTable
        cardBordered
        className="admin-main-table"
        headerTitle={`商品列表（${productRows.length}）`}
        rowKey="id"
        loading={loading}
        size={isMobile ? 'small' : 'middle'}
        columns={productColumns}
        dataSource={productRows}
        search={false}
        options={false}
        tableAlertRender={false}
        tableAlertOptionRender={false}
        pagination={{ pageSize: 20, showSizeChanger: true }}
        scroll={{ x: 1300 }}
        rowSelection={{
          selectedRowKeys: selectedProductIds,
          onChange: (keys) => setSelectedProductIds(keys),
        }}
        toolBarRender={() => [
          <Button key="new" type="primary" icon={<PlusOutlined />} onClick={openCreateProduct}>
            新建商品
          </Button>,
          <Popconfirm
            key="batch-delete"
            title={`确认删除选中的 ${selectedProductIds.length} 个商品？`}
            description="会同时删除该商品下所有卡密和订单记录"
            onConfirm={batchDeleteProducts}
            disabled={selectedProductIds.length === 0}
          >
            <Button danger icon={<DeleteOutlined />} disabled={selectedProductIds.length === 0}>
              批量删除
            </Button>
          </Popconfirm>,
        ]}
      />
    </Space>
  );

  const renderCardsPanel = () => (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <ProCard title="批量导入卡密" bordered className="admin-filter-card">
        <Form form={cardImportForm} layout="vertical" colon={false} className="admin-import-form">
          <div className="admin-import-row">
            <Form.Item
              label="选择商品"
              name="productId"
              rules={[{ required: true, message: '请选择商品' }]}
              className="admin-import-select"
            >
              <Select
                placeholder="请选择要导入卡密的商品"
                options={products.map((p) => ({ value: p.id, label: p.name }))}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <div className="admin-import-action-wrap">
              <Button type="primary" icon={<UploadOutlined />} onClick={importCards} loading={loading}>
                导入卡密
              </Button>
            </div>
          </div>
          <Form.Item
            label="卡密内容（支持换行 / 逗号 / 分号分隔）"
            name="content"
            rules={[{ required: true, message: '请输入卡密列表' }]}
          >
            <Input.TextArea
              autoSize={{ minRows: 5, maxRows: 9 }}
              placeholder={'CARD-001\nCARD-002,CARD-003;CARD-004'}
              className="admin-card-textarea"
            />
          </Form.Item>
        </Form>
      </ProCard>

      {cardsGroupedByCategory.length === 0 ? (
        <ProCard bordered>
          <Empty description="暂无卡密数据" />
        </ProCard>
      ) : (
        <ProCard
          bordered
          title="库存分组视图"
          className="admin-collapse-card"
          extra={<Text type="secondary">共 {cards.length} 条卡密</Text>}
        >
          <Collapse
            className="admin-card-collapse"
            expandIconPosition="end"
            defaultActiveKey={cardsGroupedByCategory.length ? [String(cardsGroupedByCategory[0].categoryId)] : []}
            items={cardsGroupedByCategory.map((catGroup) => ({
              key: String(catGroup.categoryId),
              label: (
                <Space wrap>
                  <Text strong>{catGroup.categoryName}</Text>
                  <TagPill type="total">总数 {catGroup.total}</TagPill>
                  <TagPill type="unsold">未售 {catGroup.unsold}</TagPill>
                  <TagPill type="sold">已售 {catGroup.sold}</TagPill>
                </Space>
              ),
              children: (
                <Collapse
                  className="admin-card-sub-collapse"
                  size="small"
                  expandIconPosition="end"
                  items={catGroup.products.map((group) => ({
                    key: String(group.productId),
                    label: (
                      <Space wrap>
                        <Text>{group.productName}</Text>
                        <TagPill type="total">总数 {group.total}</TagPill>
                        <TagPill type="unsold">未售 {group.unsold}</TagPill>
                        <TagPill type="sold">已售 {group.sold}</TagPill>
                      </Space>
                    ),
                    children: (
                      <ProTable
                        className="admin-sub-table"
                        rowKey="id"
                        size="small"
                        search={false}
                        cardBordered={false}
                        options={false}
                        tableAlertRender={false}
                        tableAlertOptionRender={false}
                        dataSource={group.rows}
                        columns={cardsColumns}
                        pagination={{ pageSize: 20, showSizeChanger: true }}
                        scroll={{ x: 980 }}
                      />
                    ),
                  }))}
                />
              ),
            }))}
          />
        </ProCard>
      )}
    </Space>
  );

  const renderOrdersPanel = () => (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <ProCard bordered title="订单筛选" className="admin-filter-card">
        <Form form={orderFilterForm} layout="vertical" className="admin-order-filter-form">
          <Form.Item name="outTradeNo" label="订单号" className="admin-order-filter-field">
            <Input placeholder="输入订单号" allowClear />
          </Form.Item>
          <Form.Item name="contact" label="联系方式" className="admin-order-filter-field">
            <Input placeholder="输入联系方式" allowClear />
          </Form.Item>
          <Form.Item name="status" label="状态" className="admin-order-filter-field">
            <Select allowClear options={STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item className="admin-order-filter-actions">
            <Space wrap>
              <Button type="primary" onClick={queryOrders}>
                查询
              </Button>
              <Button onClick={resetOrders}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </ProCard>

      <ProTable
        cardBordered
        className="admin-main-table"
        headerTitle={`订单列表（${orders.length}）`}
        rowKey="out_trade_no"
        loading={loading}
        size={isMobile ? 'small' : 'middle'}
        search={false}
        options={false}
        tableAlertRender={false}
        tableAlertOptionRender={false}
        columns={orderColumns}
        dataSource={orders}
        pagination={{ pageSize: 20, showSizeChanger: true }}
        scroll={{ x: 1300 }}
      />
    </Space>
  );

  const renderContent = () => {
    if (activeMenuKey === '/products') return renderProductsPanel();
    if (activeMenuKey === '/cards') return renderCardsPanel();
    return renderOrdersPanel();
  };

  return (
    <div className="admin-page-shell">
      <ProLayout
        className="admin-pro-layout"
        title="后台管理"
        logo={false}
        fixSiderbar
        fixedHeader
        siderWidth={236}
        collapsedButtonRender={false}
        splitMenus={false}
        layout="side"
        navTheme="light"
        contentWidth="Fluid"
        token={{
          sider: {
            colorMenuBackground: '#ffffff',
            colorTextMenu: '#334155',
            colorTextMenuSelected: '#0f172a',
            colorBgMenuItemSelected: '#e9f0fb',
          },
          header: {
            colorBgHeader: '#ffffff',
            colorHeaderTitle: '#0f172a',
          },
          pageContainer: {
            colorBgPageContainer: 'transparent',
          },
        }}
        route={{
          path: '/',
          routes: menuItems,
        }}
        location={{ pathname: activeMenuKey }}
        menu={{
          defaultOpenAll: true,
        }}
        onMenuHeaderClick={() => setActiveMenuKey('/products')}
        menuItemRender={(item, dom) => (
          <div
            role="button"
            tabIndex={0}
            className="admin-menu-clickable"
            onClick={() => handleMenuSelect(item.path)}
            onKeyDown={(event) => handleMenuKeyDown(event, item.path)}
          >
            {dom}
          </div>
        )}
      >
        <PageContainer
          className="admin-page-container"
          title={false}
          breadcrumbRender={false}
          pageHeaderRender={false}
          content={
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <div className="admin-overview-hero">
                <div className="admin-overview-copy">
                  <Breadcrumb className="admin-overview-breadcrumb" items={breadcrumbItems} />
                  <Text className="admin-overview-eyebrow">{activeSectionMeta.group}</Text>
                  <Title level={4} className="admin-overview-title">
                    {activeSectionMeta.title}
                  </Title>
                  <Text type="secondary" className="admin-overview-desc">
                    {activeSectionMeta.description}
                  </Text>
                </div>
                <div className="admin-overview-actions">
                  <Button icon={<ReloadOutlined />} loading={loading} onClick={loadAll}>
                    刷新数据
                  </Button>
                  <div className="admin-overview-time">
                    <ClockCircleOutlined />
                    <span>最近刷新：{formatDateTime(lastLoadedAt)}</span>
                  </div>
                </div>
              </div>

              <ProCard gutter={[12, 12]} wrap className="admin-kpi-wrap">
                {kpiStats.map((item) => (
                  <ProCard
                    key={item.key}
                    colSpan={isMobile ? 24 : 6}
                    bordered
                    className={`admin-kpi-card admin-kpi-card-${item.tone}`}
                  >
                    <div className="admin-kpi-head">
                      <div className="admin-kpi-icon">{item.icon}</div>
                      <div className="admin-kpi-label">{item.label}</div>
                    </div>
                    <div className="admin-kpi-value">{item.value}</div>
                  </ProCard>
                ))}
              </ProCard>
            </Space>
          }
        >
          {renderContent()}
        </PageContainer>
      </ProLayout>

      <Modal
        open={catModalOpen}
        onCancel={() => setCatModalOpen(false)}
        onOk={submitCategory}
        title={editingCategory ? '编辑分类' : '新建分类'}
        destroyOnClose
      >
        <Form form={catForm} layout="vertical">
          <Form.Item label="分类名称" name="name" rules={[{ required: true, message: '请输入分类名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="排序" name="sort" initialValue={0}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={productModalOpen}
        onCancel={() => setProductModalOpen(false)}
        onOk={submitProduct}
        title={editingProduct ? '编辑商品' : '新建商品'}
        width={760}
        destroyOnClose
      >
        <Form form={productForm} layout="vertical">
          <div className="admin-modal-grid">
            <Form.Item label="分类" name="categoryId" rules={[{ required: true, message: '请选择分类' }]}>
              <Select options={categoryOptions} />
            </Form.Item>
            <Form.Item label="状态" name="status" rules={[{ required: true, message: '请选择状态' }]}>
              <Select options={[{ label: '上架', value: 1 }, { label: '下架', value: 0 }]} />
            </Form.Item>
          </div>

          <Form.Item label="商品名称" name="name" rules={[{ required: true, message: '请输入商品名称' }]}>
            <Input />
          </Form.Item>

          <Form.Item label="商品标签（可选）" name="tag">
            <Input maxLength={50} placeholder="例如：热卖 / 新品 / 限时" />
          </Form.Item>

          <Form.Item name="imageUrl" hidden>
            <Input />
          </Form.Item>

          <Form.Item noStyle shouldUpdate>
            {() => {
              const imageUrl = productForm.getFieldValue('imageUrl');
              return (
                <Form.Item label="商品图片（可选）">
                  <Space direction="vertical" style={{ width: '100%' }} size={10}>
                    <Upload
                      accept="image/*"
                      maxCount={1}
                      showUploadList={false}
                      customRequest={uploadImage}
                      disabled={imageUploading}
                    >
                      <Button icon={<InboxOutlined />} loading={imageUploading}>
                        上传图片
                      </Button>
                    </Upload>
                    {imageUrl ? (
                      <Space direction="vertical" style={{ width: '100%' }}>
                        <img
                          src={imageUrl}
                          alt="商品图片"
                          style={{ width: 200, height: 130, objectFit: 'cover', borderRadius: 10, border: '1px solid #dbe3ef' }}
                        />
                        <Button
                          size="small"
                          icon={<DeleteOutlined />}
                          onClick={() => productForm.setFieldValue('imageUrl', '')}
                        >
                          清除图片
                        </Button>
                      </Space>
                    ) : null}
                  </Space>
                </Form.Item>
              );
            }}
          </Form.Item>

          <Form.Item label="商品描述" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>

          <div className="admin-modal-grid">
            <Form.Item label="价格" name="price" rules={[{ required: true, message: '请输入价格' }]}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="库存" name="stock" rules={[{ required: true, message: '请输入库存' }]}>
              <InputNumber min={0} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </div>

          <Form.Item label="排序权重（数字越大越靠前）" name="sort">
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
