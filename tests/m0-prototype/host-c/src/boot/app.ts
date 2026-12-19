import { defineBoot } from '#q-app';
import '../styles/host.less';
import TDesign from 'tdesign-vue-next';

export default defineBoot(({ app }) => {
  app.use(TDesign);
});
