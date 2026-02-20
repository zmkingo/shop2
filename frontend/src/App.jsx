import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { App as AntdApp, ConfigProvider } from 'antd';
import HomePage from './pages/HomePage';
import PayingPage from './pages/PayingPage';
import ResultPage from './pages/ResultPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#0f172a',
          colorInfo: '#0f172a',
          colorSuccess: '#059669',
          colorWarning: '#d97706',
          colorError: '#dc2626',
          colorBgLayout: '#f3f6fb',
          colorBgContainer: '#ffffff',
          colorBorder: '#dbe3ef',
          colorText: '#0f172a',
          colorTextSecondary: '#64748b',
          borderRadius: 14,
          borderRadiusLG: 18,
          borderRadiusSM: 10,
          fontFamily: '"Fira Sans","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif',
          controlOutline: 'transparent',
          controlOutlineWidth: 0,
        },
        components: {
          Button: {
            fontWeight: 500,
            controlHeight: 40,
            borderRadius: 12,
            defaultBg: '#ffffff',
            defaultBorderColor: '#dbe3ef',
            defaultColor: '#334155',
            defaultHoverBg: '#f8fafc',
            defaultHoverBorderColor: '#bac7dc',
            defaultHoverColor: '#0f172a',
            primaryColor: '#ffffff',
            colorPrimary: '#0f172a',
            colorPrimaryHover: '#1f2937',
            colorPrimaryActive: '#0f172a',
            dangerColor: '#dc2626',
            colorError: '#dc2626',
            colorErrorHover: '#b91c1c',
            colorErrorActive: '#991b1b',
            dangerShadow: 'none',
            defaultShadow: 'none',
            primaryShadow: 'none',
          },
          Card: {
            borderRadiusLG: 18,
            headerBg: '#ffffff',
          },
          Layout: {
            siderBg: '#ffffff',
            headerBg: '#ffffff',
            bodyBg: '#f3f6fb',
          },
          Menu: {
            itemHeight: 44,
            itemBorderRadius: 12,
            itemMarginInline: 8,
            itemSelectedBg: '#e9f0fb',
            itemSelectedColor: '#0f172a',
            itemColor: '#334155',
          },
          Tabs: {
            itemColor: '#475569',
            itemSelectedColor: '#0f172a',
            itemActiveColor: '#0f172a',
            inkBarColor: '#0f172a',
          },
          Input: {
            borderRadius: 12,
            controlHeight: 42,
            colorBgContainer: '#f8fafc',
            colorBorder: '#d5deeb',
            colorTextPlaceholder: '#94a3b8',
            activeBorderColor: '#9fb4de',
            hoverBorderColor: '#b8c5db',
            activeShadow: '0 0 0 3px rgba(59,130,246,0.12)',
          },
          InputNumber: {
            borderRadius: 12,
            controlHeight: 42,
            colorBgContainer: '#f8fafc',
            colorBorder: '#d5deeb',
            activeBorderColor: '#9fb4de',
            hoverBorderColor: '#b8c5db',
            activeShadow: '0 0 0 3px rgba(59,130,246,0.12)',
          },
          Select: {
            borderRadius: 12,
            activeBorderColor: '#9fb4de',
            hoverBorderColor: '#b8c5db',
            activeOutlineColor: 'rgba(59, 130, 246, 0.14)',
            selectorBg: '#f8fafc',
            optionActiveBg: '#f3f7ff',
            optionSelectedBg: '#eaf1ff',
            optionSelectedColor: '#0f172a',
          },
        },
      }}
    >
      <AntdApp>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/paying/:outTradeNo" element={<PayingPage />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/result/:outTradeNo" element={<ResultPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AntdApp>
    </ConfigProvider>
  );
}
