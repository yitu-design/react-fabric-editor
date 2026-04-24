import clsx from 'clsx';
import Heading from '@theme/Heading';
import Translate from '@docusaurus/Translate';
import styles from './styles.module.css';

const FeatureList = [
  {
    titleId: 'home.features3.modular.title',
    titleDefault: '模块化组件',
    Svg: require('@site/static/img/undraw_design_notes_8dmv.svg').default,
    descId: 'home.features3.modular.desc',
    descDefault: 'Ydesign 提供了丰富的 JS 模块与 React 组件，让你可以在一天之内搭建起一个可用版本。',
  },
  {
    titleId: 'home.features3.full.title',
    titleDefault: '完整的画布编辑能力',
    Svg: require('@site/static/img/undraw_abstract_x68e.svg').default,
    descId: 'home.features3.full.desc',
    descDefault: 'Ydesign 内置构建专业设计工具所需的全部能力：元素选择、文本样式、图片滤镜、撤销与重做、智能裁剪等等。',
  },
  {
    titleId: 'home.features3.api.title',
    titleDefault: '简洁的 API',
    Svg: require('@site/static/img/undraw_dev_productivity_umsq.svg').default,
    descId: 'home.features3.api.desc',
    descDefault: 'Ydesign 在内部封装了大量复杂度，对外保留一套干净而强大的 API，供开发者调用。',
  },
];

function Feature({ Svg, titleId, titleDefault, descId, descDefault }) {
  return (
    <div className={clsx('col col--4')}>
      <div className="text--center">
        <Svg className={styles.featureSvg} role="img" />
      </div>
      <div className="text--center padding-horiz--md">
        <Heading as="h3">
          <Translate id={titleId}>{titleDefault}</Translate>
        </Heading>
        <p>
          <Translate id={descId}>{descDefault}</Translate>
        </p>
      </div>
    </div>
  );
}

export default function HomepageFeatures() {
  return (
    <section className={styles.features} style={{ paddingBottom: 150 }}>
      <div className="container">
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}
