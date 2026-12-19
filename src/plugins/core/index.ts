import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';

export function setupCorePlugins() {
  NProgress.configure({ showSpinner: false });
  dayjs.locale('zh-cn');
}
