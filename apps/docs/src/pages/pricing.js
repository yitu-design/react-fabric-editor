import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import useBaseUrl from '@docusaurus/useBaseUrl';

export default function Pricing() {
  const { siteConfig } = useDocusaurusContext();

  return (
    <Layout
      title={translate({
        id: 'page.pricing.meta.title',
        message: `价格方案 | ${siteConfig.title}`,
        description: 'The meta title of the pricing page',
      })}
      description={translate({
        id: 'page.pricing.meta.description',
        message: '查看 Ydesign 的价格方案与套餐选项。',
        description: 'The meta description of the pricing page',
      })}
    >
      <main>
        <h2 id="price" style={{ textAlign: 'center', padding: 40 }}>
          <Translate id="page.pricing.heading" description="The heading of the pricing page">
            价格方案
          </Translate>
        </h2>
        <div>
          <div className="container" style={{ maxWidth: '100%' }}>
            <div className="panel pricing-table">
              {/* ===== 非商用 ===== */}
              <div className="pricing-plan">
                <h2 className="pricing-header">
                  <Translate id="pricing.plan.noncommercial.name">非商用版</Translate>
                </h2>
                <ul className="pricing-features">
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.noncommercial.f1">仅限非商业用途或开发测试</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.noncommercial.f2">页面上需保留指向 polotno 的小型回链</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.noncommercial.f3">包含全部 polotno 核心功能</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.noncommercial.f4">基础社区支持</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.noncommercial.f5">不支持“移除图片背景”</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate
                      id="pricing.plan.noncommercial.f6"
                      values={{
                        cloudRenderLink: (
                          <a href="/docs/cloud-render" target="_blank">
                            <Translate id="pricing.common.cloudRenderLink">云端渲染 API</Translate>
                          </a>
                        ),
                      }}
                    >
                      {'不支持 {cloudRenderLink}'}
                    </Translate>
                  </li>
                </ul>
                <p className="pricing-price">
                  <Translate id="pricing.plan.noncommercial.price">免费</Translate>
                </p>
                <a
                  href={useBaseUrl('docs/overview')}
                  className="pricing-button"
                  onClick={() => {
                    window.plausible?.('get-started-from-plan');
                  }}
                >
                  <Translate id="pricing.common.getStarted">开始使用</Translate>
                </a>
              </div>

              {/* ===== 小型团队 ===== */}
              <div className="pricing-plan">
                <h2 className="pricing-header">
                  <Translate id="pricing.plan.small.name">小型团队</Translate>
                </h2>
                <ul className="pricing-features">
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.small.f1">可用于商业与非商业用途</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.small.f2">单域名，每日活跃用户上限 300</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.small.f3">无水印、无强制回链</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.small.f4">邮件技术支持</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.small.f5">不支持“移除图片背景”</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate
                      id="pricing.plan.small.f6"
                      values={{
                        cloudRenderLink: (
                          <a href="/docs/cloud-render" target="_blank">
                            <Translate id="pricing.common.cloudRenderLink">云端渲染 API</Translate>
                          </a>
                        ),
                      }}
                    >
                      {'不支持 {cloudRenderLink}'}
                    </Translate>
                  </li>
                </ul>
                <p className="pricing-price">
                  <Translate id="pricing.plan.small.price">187 美元 / 月</Translate>
                </p>
                <a
                  href="https://buy.paddle.com/product/652979"
                  className="pricing-button"
                  target="_blank"
                  onClick={() => {
                    window.plausible?.('small-plan-buy');
                  }}
                >
                  <Translate id="pricing.common.buy">购买</Translate>
                </a>
              </div>

              {/* ===== 企业版 ===== */}
              <div className="pricing-plan">
                <h2 className="pricing-header">
                  <Translate id="pricing.plan.enterprise.name">企业版</Translate>
                </h2>
                <ul className="pricing-features">
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.enterprise.f1">可用于商业与非商业用途</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.enterprise.f2">不限域名、不限日活用户</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.enterprise.f3">无水印、无强制回链</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.enterprise.f4">高优先级功能请求与技术支持</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.enterprise.f5">每月 1000 次“移除背景”API 调用</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate
                      id="pricing.plan.enterprise.f6"
                      values={{
                        cloudRenderLink: (
                          <a href="/docs/cloud-render" target="_blank">
                            <Translate id="pricing.common.cloudRenderingLink">云端渲染 API</Translate>
                          </a>
                        ),
                      }}
                    >
                      {'每月 15000 次 {cloudRenderLink} 调用'}
                    </Translate>
                  </li>
                </ul>
                <p className="pricing-price">
                  <Translate id="pricing.plan.enterprise.price">385 美元 / 月</Translate>
                </p>
                <a
                  href="https://buy.paddle.com/product/652978"
                  className="pricing-button is-featured"
                  target="_blank"
                  onClick={() => {
                    window.plausible?.('large-plan-buy');
                  }}
                >
                  <Translate id="pricing.common.buy">购买</Translate>
                </a>
              </div>

              {/* ===== 源码授权 ===== */}
              <div className="pricing-plan">
                <h2 className="pricing-header">
                  <Translate id="pricing.plan.ultimate.name">源码授权版</Translate>
                </h2>
                <ul className="pricing-features">
                  <li className="pricing-features-item">
                    <strong>
                      <Translate id="pricing.plan.ultimate.f1">完整的 Polotno 编辑器源代码访问权限</Translate>
                    </strong>
                  </li>
                  <li className="pricing-features-item">
                    <strong>
                      <Translate id="pricing.plan.ultimate.f2">包含企业版授权</Translate>
                    </strong>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.ultimate.f3">Polotno 内部实现的咨询支持</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.ultimate.f4">Bug 修复的高优先级处理</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.ultimate.f5">代码重构的高优先级支持</Translate>
                  </li>
                  <li className="pricing-features-item">
                    <Translate id="pricing.plan.ultimate.f6">续订订阅可长期获得升级与新版本</Translate>
                  </li>
                </ul>
                <p className="pricing-price">
                  <Translate id="pricing.plan.ultimate.price">
                    {'首次购买 25000 美元\n之后每年 5000 美元'}
                  </Translate>
                </p>
                <a
                  href="mailto:anton@polotno.com?subject=We%20are%20interested%20in%20Polotno%20%22Ultimate%20source%20solution%22%20plan.&body=Please%20describe%20your%20situation%20and%20requirements."
                  className="pricing-button"
                  target="_blank"
                  onClick={() => {
                    window.plausible?.('custom-solution-request');
                  }}
                >
                  <Translate id="pricing.common.contact">联系我们</Translate>
                </a>
              </div>
            </div>
          </div>
        </div>

        <section
          className="container"
          style={{
            textAlign: 'center',
            paddingBottom: '50px',
            paddingTop: '50px',
            fontSize: '1.5rem',
          }}
        >
          <Translate
            id="pricing.cta.notFit"
            values={{
              link: (
                <a href="mailto:anton@polotno.com?subject=We%20need%20a%20different%20Polotno%20plan.&body=Describe%20your%20needs." target="_blank">
                  <Translate id="pricing.cta.notFit.link">告诉我们你的需求</Translate>
                </a>
              ),
            }}
          >
            {'这些方案不适合你？{link}'}
          </Translate>
        </section>
        <section
          className="container"
          style={{
            textAlign: 'center',
            paddingBottom: '50px',
            paddingTop: '50px',
            fontSize: '2.5rem',
          }}
        >
          <Translate
            id="pricing.cta.customDev"
            values={{
              link: (
                <a href="mailto:anton@polotno.com?subject=We%20need%20custom%20development.&body=Describe%20your%20needs." target="_blank">
                  <Translate id="pricing.cta.customDev.link">联系我们</Translate>
                </a>
              ),
            }}
          >
            {'需要定制开发服务？{link}'}
          </Translate>
        </section>
      </main>

      <main>
        <section>
          <div className="container">
            <h2>
              <Translate id="pricing.faq.title">常见问题</Translate>
            </h2>

            <h3>
              <Translate id="pricing.faq.q1">什么时候需要选择“定制开发”？</Translate>
            </h3>
            <p>
              <Translate id="pricing.faq.a1">
                Polotno 面向开发者提供框架能力，接入与定制需要你自己的研发资源。如果你的研发资源非常有限，或希望缩短开发周期，可以考虑“定制开发”方案，具体价格会根据需求单独沟通确认。
              </Translate>
            </p>
            <h3>
              <Translate id="pricing.faq.q2">付费方案是否能获得完整源码？</Translate>
            </h3>
            <p>
              <Translate id="pricing.faq.a2">
                Polotno 默认以压缩后的 JavaScript npm 包形式发布。只有“源码授权版”用户才能获得完整源码访问权限。
              </Translate>
            </p>

            <h3>
              <Translate id="pricing.faq.q3">服务端会接收到哪些数据？</Translate>
            </h3>
            <p>
              <Translate
                id="pricing.faq.a3"
                values={{
                  privacyLink: (
                    <a href="/privacy">
                      <Translate id="pricing.faq.privacyLink">隐私政策</Translate>
                    </a>
                  ),
                }}
              >
                {'仅传输 Polotno 核心功能运行所必需的最少信息。不会上传任何个人信息、Cookie 或你的站点数据。更多细节请阅读{privacyLink}。'}
              </Translate>
            </p>

            <h3>
              <Translate id="pricing.faq.q4">订阅是否会自动续费？</Translate>
            </h3>
            <p>
              <Translate
                id="pricing.faq.a4"
                values={{
                  cabinetLink: (
                    <a href="/cabinet">
                      <Translate id="pricing.faq.cabinetLink">用户后台</Translate>
                    </a>
                  ),
                }}
              >
                {'是的，订阅会按月或按年自动续费。你可以随时在{cabinetLink}中取消订阅。'}
              </Translate>
            </p>
          </div>
        </section>
      </main>
    </Layout>
  );
}
