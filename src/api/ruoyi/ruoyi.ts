import { bindOperation, prepareRequest } from './mutator';

import type { HttpResult, NdsAPI } from 'quasar-app-extension-nds-request-api';

export type AnnotationsAudienceItem = (typeof AnnotationsAudienceItem)[keyof typeof AnnotationsAudienceItem];

export const AnnotationsAudienceItem = {
  user: 'user',
  assistant: 'assistant'
} as const;

export interface Annotations {
  audience?: AnnotationsAudienceItem[];
  lastModified?: string;
  priority?: number;
}

export interface Tree {
  children?: Tree[];
  id?: string;
  name?: string;
  parentId?: string;
}

export type InstanceVariableMap = { [key: string]: unknown };

export interface Instance {
  activityStatus?: number;
  businessId?: string;
  createBy?: string;
  createTime?: string;
  defJson?: string;
  definitionId?: number;
  delFlag?: string;
  ext?: string;
  flowName?: string;
  flowStatus?: string;
  formCustom?: string;
  formPath?: string;
  id?: number;
  nodeCode?: string;
  nodeName?: string;
  nodeType?: number;
  tenantId?: string;
  updateBy?: string;
  updateTime?: string;
  variable?: string;
  variableMap?: InstanceVariableMap;
}

export type InfoItemContentStyle = { [key: string]: unknown };

export type InfoItemPrefixStyle = { [key: string]: unknown };

export type InfoItemRowStyle = { [key: string]: unknown };

export interface InfoItem {
  content?: string;
  contentStyle?: InfoItemContentStyle;
  prefix?: string;
  prefixStyle?: InfoItemPrefixStyle;
  rowStyle?: InfoItemRowStyle;
}

export type PromptContentDialogStyle = { [key: string]: unknown };

export interface PromptContent {
  dialogStyle?: PromptContentDialogStyle;
  info?: InfoItem[];
}

export type SkipJsonExtMap = { [key: string]: unknown };

export interface SkipJson {
  coordinate?: string;
  createBy?: string;
  extMap?: SkipJsonExtMap;
  nextNodeCode?: string;
  nowNodeCode?: string;
  promptContent?: string[];
  skipCondition?: string;
  skipName?: string;
  skipType?: string;
  status?: number;
  updateBy?: string;
}

export type NodeJsonExtMap = { [key: string]: unknown };

export interface NodeJson {
  anyNodeSkip?: string;
  coordinate?: string;
  createBy?: string;
  ext?: string;
  extMap?: NodeJsonExtMap;
  formCustom?: string;
  formPath?: string;
  listenerPath?: string;
  listenerType?: string;
  nodeCode?: string;
  nodeName?: string;
  nodeRatio?: string;
  nodeType?: number;
  permissionFlag?: string;
  promptContent?: PromptContent;
  skipList?: SkipJson[];
  status?: number;
  updateBy?: string;
  version?: string;
}

export type DefJsonExtMap = { [key: string]: unknown };

export interface DefJson {
  category?: string;
  categoryList?: Tree[];
  chartStatusColor?: string[];
  createBy?: string;
  ext?: string;
  extMap?: DefJsonExtMap;
  flowCode?: string;
  flowName?: string;
  formCustom?: string;
  formPath?: string;
  formPathList?: Tree[];
  id?: number;
  instance?: Instance;
  isPublish?: number;
  listenerPath?: string;
  listenerType?: string;
  modelValue?: string;
  nodeList?: NodeJson[];
  topText?: string;
  topTextShow?: boolean;
  updateBy?: string;
  version?: string;
}

export interface ApiResultDefJson {
  code?: number;
  data?: DefJson;
  msg?: string;
}

export interface Form {
  createBy?: string;
  createTime?: string;
  delFlag?: string;
  ext?: string;
  formCode?: string;
  formContent?: string;
  formName?: string;
  formPath?: string;
  formType?: number;
  id?: number;
  isPublish?: number;
  tenantId?: string;
  updateBy?: string;
  updateTime?: string;
  version?: string;
}

export interface FlowDto {
  data?: unknown;
  form?: Form;
  formContent?: string;
  id?: number;
}

export interface ApiResultFlowDto {
  code?: number;
  data?: FlowDto;
  msg?: string;
}

export interface HandlerAuth {
  createTime?: string;
  groupName?: string;
  handlerCode?: string;
  handlerName?: string;
  storageId?: string;
}

export interface FlowPageHandlerAuth {
  code?: number;
  msg?: string;
  rows?: HandlerAuth[];
  total?: number;
}

export interface HandlerSelectVo {
  handlerAuths?: FlowPageHandlerAuth;
  treeSelections?: Tree[];
}

export interface ApiResultHandlerSelectVo {
  code?: number;
  data?: HandlerSelectVo;
  msg?: string;
}

export interface ApiResultInstance {
  code?: number;
  data?: Instance;
  msg?: string;
}

export interface Dict {
  childList?: Dict[];
  label?: string;
  value?: string;
}

export interface ApiResultListDict {
  code?: number;
  data?: Dict[];
  msg?: string;
}

export interface ApiResultListForm {
  code?: number;
  data?: Form[];
  msg?: string;
}

export interface HandlerFeedBackVo {
  handlerName?: string;
  storageId?: string;
}

export interface ApiResultListHandlerFeedBackVo {
  code?: number;
  data?: HandlerFeedBackVo[];
  msg?: string;
}

export interface ListenerVo {
  description?: string;
  path?: string;
  type?: string;
}

export interface ApiResultListListenerVo {
  code?: number;
  data?: ListenerVo[];
  msg?: string;
}

export interface DictItem {
  label?: string;
  selected?: boolean;
  value?: string;
}

export interface ChildNode {
  code?: string;
  dateFormat?: string;
  dateType?: string;
  desc?: string;
  dict?: DictItem[];
  label?: string;
  min?: string;
  multiple?: boolean;
  must?: boolean;
  precision?: number;
  step?: string;
  type?: number;
}

export interface NodeExt {
  childs?: ChildNode[];
  code?: string;
  desc?: string;
  name?: string;
  type?: number;
}

export interface ApiResultListNodeExt {
  code?: number;
  data?: NodeExt[];
  msg?: string;
}

export interface ApiResultListString {
  code?: number;
  data?: string[];
  msg?: string;
}

export interface ApiResultString {
  code?: number;
  data?: string;
  msg?: string;
}

export interface ApiResultVoid {
  code?: number;
  data?: unknown;
  msg?: string;
}

export interface WarmFlowVo {
  framework?: string;
  tokenNameList?: string[];
}

export interface ApiResultWarmFlowVo {
  code?: number;
  data?: WarmFlowVo;
  msg?: string;
}

export type _AudioContentMeta = { [key: string]: unknown };

export interface Content {
  type: string;
}

export type AudioContent = Content & {
  _meta?: _AudioContentMeta;
  annotations?: Annotations;
  data?: string;
  mimeType?: string;
};

/**
 * 流程变量
 */
export type BackProcessBoVariables = { [key: string]: unknown };

/**
 * 驳回参数请求
 */
export interface BackProcessBo {
  /** 附件id */
  fileId?: string;
  /** 办理意见 */
  message?: string;
  /** 消息类型 */
  messageType?: string[];
  /** 驳回的节点id(目前未使用，直接驳回到申请人) */
  nodeCode?: string;
  /** 通知 */
  notice?: string;
  /** 任务ID */
  taskId: number;
  /** 流程变量 */
  variables?: BackProcessBoVariables;
}

export type _BlobResourceContentsMeta = { [key: string]: unknown };

export interface ResourceContents {}

export type BlobResourceContents = ResourceContents & {
  _meta?: _BlobResourceContentsMeta;
  blob?: string;
  mimeType?: string;
  uri?: string;
};

/**
 * 按钮权限视图对象。
 */
export interface ButtonPermissionVo {
  /** 唯一编码 */
  code?: string;
  /** 是否显示 */
  show?: boolean;
  /** 选项值 */
  value?: string;
}

export type CacheListInfoVoCommandStatsItem = { [key: string]: string };

/**
 * 信息
 */
export type CacheListInfoVoInfo = { [key: string]: string };

/**
 * 缓存监控列表信息
 */
export interface CacheListInfoVo {
  /** 命令统计 */
  commandStats?: CacheListInfoVoCommandStatsItem[];
  /** 数据库 */
  dbSize?: number;
  /** 信息 */
  info?: CacheListInfoVoInfo;
}

/**
 * 图片验证码响应对象。
 */
export interface CaptchaVo {
  /** 是否启用验证码 */
  captchaEnabled?: boolean;
  /** Base64 图片数据 */
  img?: string;
  /** 验证码标识 */
  uuid?: string;
}

/**
 * 弹窗选择的办理人
 */
export type CompleteTaskBoAssigneeMap = { [key: string]: unknown };

/**
 * 流程变量
 */
export type CompleteTaskBoVariables = { [key: string]: unknown };

/**
 * 流程抄送请求对象。
 */
export interface FlowCopyBo {
  /** 用户昵称 */
  nickName?: string;
  /** 用户id */
  userId?: number;
}

/**
 * 办理任务请求对象
 */
export interface CompleteTaskBo {
  /** 弹窗选择的办理人 */
  assigneeMap?: CompleteTaskBoAssigneeMap;
  /** 扩展变量(此处为逗号分隔的ossId) */
  ext?: string;
  /** 附件id */
  fileId?: string;
  /** 抄送人员 */
  flowCopyList?: FlowCopyBo[];
  /** 办理人(可不填 用于覆盖当前节点办理人) */
  handler?: string;
  /** 办理意见 */
  message?: string;
  /** 消息类型 */
  messageType?: string[];
  /** 消息通知 */
  notice?: string;
  /** 任务id */
  taskId: number;
  /** 流程变量 */
  variables?: CompleteTaskBoVariables;
}

export interface Skip {
  coordinate?: string;
  createBy?: string;
  createTime?: string;
  definitionId?: number;
  delFlag?: string;
  id?: number;
  nextNodeCode?: string;
  nextNodeType?: number;
  nodeId?: number;
  nowNodeCode?: string;
  nowNodeType?: number;
  skipCondition?: string;
  skipName?: string;
  skipType?: string;
  tenantId?: string;
  updateBy?: string;
  updateTime?: string;
}

export interface Node {
  anyNodeSkip?: string;
  coordinate?: string;
  createBy?: string;
  createTime?: string;
  definitionId?: number;
  delFlag?: string;
  ext?: string;
  formCustom?: string;
  formPath?: string;
  id?: number;
  listenerPath?: string;
  listenerType?: string;
  nodeCode?: string;
  nodeName?: string;
  nodeRatio?: string;
  nodeType?: number;
  permissionFlag?: string;
  skipList?: Skip[];
  tenantId?: string;
  updateBy?: string;
  updateTime?: string;
  /** @deprecated */
  version?: string;
}

export interface User {
  associated?: number;
  createBy?: string;
  createTime?: string;
  delFlag?: string;
  id?: number;
  processedBy?: string;
  tenantId?: string;
  type?: string;
  updateBy?: string;
  updateTime?: string;
}

export interface Definition {
  activityStatus?: number;
  category?: string;
  createBy?: string;
  createTime?: string;
  delFlag?: string;
  ext?: string;
  flowCode?: string;
  flowName?: string;
  formCustom?: string;
  formPath?: string;
  id?: number;
  isPublish?: number;
  listenerPath?: string;
  listenerType?: string;
  modelValue?: string;
  nodeList?: Node[];
  tenantId?: string;
  updateBy?: string;
  updateTime?: string;
  userList?: User[];
  version?: string;
}

export interface TreeNodeConfig {
  childrenKey?: string;
  deep?: number;
  idKey?: string;
  nameKey?: string;
  parentIdKey?: string;
  weightKey?: string;
}

export type TreeStringName = {
  empty?: boolean;
};

export interface TreeString {
  config?: TreeNodeConfig;
  empty?: boolean;
  id?: string;
  name?: TreeStringName;
  parentId?: string;
  weight?: unknown;
  [key: string]: unknown;
}

/**
 * 角色部门列表树信息
 */
export interface DeptTreeSelectVo {
  /** 选中部门列表 */
  checkedKeys?: number[];
  /** 下拉树结构列表 */
  depts?: TreeString[];
}

export type _EmbeddedResourceMeta = { [key: string]: unknown };

export type _TextResourceContentsMeta = { [key: string]: unknown };

export type TextResourceContents = ResourceContents & {
  _meta?: _TextResourceContentsMeta;
  mimeType?: string;
  text?: string;
  uri?: string;
};

export type EmbeddedResource = Content & {
  _meta?: _EmbeddedResourceMeta;
  annotations?: Annotations;
  resource?: BlobResourceContents | TextResourceContents;
};

/**
 * 带有下拉选的Excel导出
 */
export interface ExportDemoVo {
  /**
   * 县
   *  <p>
   *  级联下拉
   */
  area?: string;
  /** 数据库中的县ID */
  areaId?: number;
  /**
   * 市
   *  <p>
   *  级联下拉
   */
  city?: string;
  /** 数据库中的市ID */
  cityId?: number;
  /** Email */
  email?: string;
  /**
   * 性别
   *  <p>
   *  使用ExcelDictFormat注解需要进行下拉选的部分
   */
  gender?: string;
  /** 用户昵称 */
  nickName?: string;
  /** 手机号 */
  phoneNumber?: string;
  /**
   * 省
   *  <p>
   *  级联下拉，仅判断是否选了
   */
  province?: string;
  /**
   * 数据库中的省ID
   *  </p>
   *  处理完毕后再判断是否市正确的值
   */
  provinceId?: number;
  /**
   * 用户类型
   *  </p>
   *  使用ExcelEnumFormat注解需要进行下拉选的部分
   */
  userStatus?: string;
}

/**
 * 撤销流程请求对象。
 */
export interface FlowCancelBo {
  /** 业务 ID */
  businessId?: string;
  /** 撤销说明 */
  message?: string;
}

/**
 * 流程分类业务对象 wf_category
 */
export interface FlowCategoryBo {
  /** 流程分类ID */
  categoryId: number;
  /**
   * 流程分类名称
   * @minLength 1
   */
  categoryName: string;
  /** 显示顺序 */
  orderNum?: number;
  /** 父流程分类id */
  parentId: number;
}

/**
 * 流程分类视图对象 wf_category
 */
export interface FlowCategoryVo {
  /** 祖级列表 */
  ancestors?: string;
  /** 流程分类ID */
  categoryId?: number;
  /** 流程分类名称 */
  categoryName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 显示顺序 */
  orderNum?: number;
  /** 父级分类id */
  parentId?: number;
  /** 父级分类名称 */
  parentName?: string;
}

/**
 * 流程抄送视图对象。
 */
export interface FlowCopyVo {
  /** 用户昵称 */
  nickName?: string;
  /** 用户id */
  userId?: number;
}

export interface FlowDefinition {
  activityStatus?: number;
  category?: string;
  createBy?: string;
  createTime?: string;
  delFlag?: string;
  ext?: string;
  flowCode?: string;
  flowName?: string;
  formCustom?: string;
  formPath?: string;
  id?: number;
  isPublish?: number;
  listenerPath?: string;
  listenerType?: string;
  modelValue?: string;
  nodeList?: Node[];
  tenantId?: string;
  updateBy?: string;
  updateTime?: string;
  userList?: User[];
  version?: string;
}

/**
 * 流程定义视图
 */
export interface FlowDefinitionVo {
  /** 流程激活状态（0挂起 1激活） */
  activityStatus?: number;
  /** 流程分类id */
  category?: string;
  /** 流程分类名称 */
  categoryName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 删除标记 */
  delFlag?: string;
  /** 扩展字段，预留给业务系统使用 */
  ext?: string;
  /** 流程定义编码 */
  flowCode?: string;
  /** 流程定义名称 */
  flowName?: string;
  /** 审批表单是否自定义（Y是 N否） */
  formCustom?: string;
  /** 审批表单路径 */
  formPath?: string;
  /** 流程定义主键 */
  id?: number;
  /** 是否发布（0未发布 1已发布 9失效） */
  isPublish?: number;
  /** 监听器路径 */
  listenerPath?: string;
  /** 监听器类型 */
  listenerType?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 流程版本 */
  version?: string;
}

/**
 * 历史任务视图
 */
export interface FlowHisTaskVo {
  /** 审批者 */
  approver?: string;
  /** 审批者 */
  approverName?: string;
  /** 业务编码 */
  businessCode?: string;
  /** 业务id */
  businessId?: string;
  /** 业务标题 */
  businessTitle?: string;
  /** 流程分类id */
  category?: string;
  /** 流程分类名称 */
  categoryName?: string;
  /** 协作人(只有转办、会签、票签、委派) */
  collaborator?: string;
  /** 协作方式(1审批 2转办 3委派 4会签 5票签 6加签 7减签) */
  cooperateType?: number;
  /** 协作方式(1审批 2转办 3委派 4会签 5票签 6加签 7减签) */
  cooperateTypeName?: string;
  /** 创建者 */
  createBy?: string;
  /** 申请人 */
  createByName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 对应flow_definition表的id */
  definitionId?: number;
  /** 删除标记 */
  delFlag?: string;
  /** 业务详情 存业务类的json */
  ext?: string;
  /** 流程定义编码 */
  flowCode?: string;
  /** 流程定义名称 */
  flowName?: string;
  /** 流程状态 */
  flowStatus?: string;
  /** 流程状态 */
  flowStatusName?: string;
  /** 任务状态 */
  flowTaskStatus?: string;
  /** 审批表单是否自定义（Y是 N否） */
  formCustom?: string;
  /** 审批表单路径 */
  formPath?: string;
  /** 历史任务主键 */
  id?: number;
  /** 流程实例表id */
  instanceId?: number;
  /** 审批意见 */
  message?: string;
  /** 开始节点编码 */
  nodeCode?: string;
  /** 开始节点名称 */
  nodeName?: string;
  /** 开始节点类型（0开始节点 1中间节点 2结束节点 3互斥网关 4并行网关） */
  nodeType?: number;
  /** 权限标识 permissionFlag的list形式 */
  permissionList?: string[];
  /** 运行时长 */
  runDuration?: string;
  /** 跳转类型（PASS通过 REJECT退回 NONE无动作） */
  skipType?: string;
  /** 目标节点编码 */
  targetNodeCode?: string;
  /** 结束节点名称 */
  targetNodeName?: string;
  /** 任务表id */
  taskId?: number;
  /** 更新时间 */
  updateTime?: string;
  /** 流程版本号 */
  version?: string;
}

/**
 * 流程实例业务扩展对象 flow_instance_biz_ext
 */
export interface FlowInstanceBizExt {
  /** 业务编码 */
  businessCode?: string;
  /** 业务ID */
  businessId?: string;
  /** 业务标题 */
  businessTitle?: string;
  /** 创建者 */
  createBy?: number;
  /** 创建部门 */
  createDept?: number;
  /** 创建时间 */
  createTime?: string;
  /** 删除标志（0代表存在 1代表删除） */
  delFlag?: string;
  /** 主键 */
  id?: number;
  /** 流程实例ID */
  instanceId?: number;
  /** 更新者 */
  updateBy?: number;
  /** 更新时间 */
  updateTime?: string;
}

/**
 * 流程实例查询条件对象。
 */
export interface FlowInstanceBo {
  /** 业务id */
  businessId?: string;
  /** 流程分类id */
  category?: string;
  /** 申请人Ids */
  createByIds?: string[];
  /** 流程定义编码 */
  flowCode?: string;
  /** 流程定义名称 */
  flowName?: string;
  /** 任务名称 */
  nodeName?: string;
  /** 任务发起人 */
  startUserId?: string;
}

/**
 * 流程实例视图对象。
 */
export interface FlowInstanceVo {
  /** 流程激活状态（0挂起 1激活） */
  activityStatus?: number;
  /** 业务编码 */
  businessCode?: string;
  /** 业务id */
  businessId?: string;
  /** 业务标题 */
  businessTitle?: string;
  /** 流程分类id */
  category?: string;
  /** 流程分类名称 */
  categoryName?: string;
  /** 创建者 */
  createBy?: string;
  /** 申请人 */
  createByName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 对应flow_definition表的id */
  definitionId?: number;
  /** 删除标记 */
  delFlag?: string;
  /** 扩展字段，预留给业务系统使用 */
  ext?: string;
  /** 流程定义编码 */
  flowCode?: string;
  /** 流程定义名称 */
  flowName?: string;
  /** 流程状态 */
  flowStatus?: string;
  /** 流程状态 */
  flowStatusName?: string;
  /** 审批表单是否自定义（Y是 N否） */
  formCustom?: string;
  /** 审批表单路径 */
  formPath?: string;
  /** 流程实例ID。 */
  id?: number;
  /** 流程节点编码   每个流程的nodeCode是唯一的,即definitionId+nodeCode唯一,在数据库层面做了控制 */
  nodeCode?: string;
  /** 流程节点名称 */
  nodeName?: string;
  /** 节点类型（0开始节点 1中间节点 2结束节点 3互斥网关 4并行网关） */
  nodeType?: number;
  /** 更新时间 */
  updateTime?: string;
  /** 流程变量 */
  variable?: string;
  /** 流程定义版本 */
  version?: string;
}

/**
 * 作废流程请求对象。
 */
export interface FlowInvalidBo {
  /** 作废意见 */
  comment?: string;
  /** 流程实例 ID */
  id?: number;
}

/**
 * 流程变量
 */
export type FlowNextNodeBoVariables = { [key: string]: unknown };

/**
 * 查询下一节点信息的请求对象。
 */
export interface FlowNextNodeBo {
  /** 任务id */
  taskId?: number;
  /** 流程变量 */
  variables?: FlowNextNodeBoVariables;
}

export interface FlowNode {
  anyNodeSkip?: string;
  coordinate?: string;
  createBy?: string;
  createTime?: string;
  definitionId?: number;
  delFlag?: string;
  ext?: string;
  formCustom?: string;
  formPath?: string;
  id?: number;
  listenerPath?: string;
  listenerType?: string;
  nodeCode?: string;
  nodeName?: string;
  nodeRatio?: string;
  nodeType?: number;
  permissionFlag?: string;
  skipList?: Skip[];
  tenantId?: string;
  updateBy?: string;
  updateTime?: string;
  /** @deprecated */
  version?: string;
}

/**
 * 请求参数
 */
export type FlowSpelBoParams = { [key: string]: unknown };

/**
 * 流程spel表达式定义业务对象 flow_spel
 */
export interface FlowSpelBo {
  /** 组件名称 */
  componentName?: string;
  /** 主键id */
  id?: number;
  /** 方法名 */
  methodName?: string;
  /** 参数 */
  methodParams?: string;
  /** 请求参数 */
  params?: FlowSpelBoParams;
  /** 备注 */
  remark?: string;
  /**
   * 状态（0正常 1停用）
   * @minLength 1
   */
  status: string;
  /**
   * 预览spel值
   * @minLength 1
   */
  viewSpel: string;
}

/**
 * 流程spel表达式定义视图对象 flow_spel
 */
export interface FlowSpelVo {
  /** 组件名称 */
  componentName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 主键id */
  id?: number;
  /** 方法名 */
  methodName?: string;
  /** 参数 */
  methodParams?: string;
  /** 备注 */
  remark?: string;
  /** 状态（0正常 1停用） */
  status?: string;
  /** 预览spel值 */
  viewSpel?: string;
}

/**
 * 请求参数
 */
export type FlowTaskBoParams = { [key: string]: unknown };

/**
 * 任务请求对象
 */
export interface FlowTaskBo {
  /** 流程分类id */
  category?: string;
  /** 申请人Ids */
  createByIds?: number[];
  /** 流程定义编码 */
  flowCode?: string;
  /** 流程定义名称 */
  flowName?: string;
  /** 流程状态 */
  flowStatus?: string;
  /** 流程实例id */
  instanceId?: number;
  /** 任务名称 */
  nodeName?: string;
  /** 请求参数 */
  params?: FlowTaskBoParams;
  /** 权限列表 */
  permissionList?: string[];
}

/**
 * 自定义参数 Map
 *  <p>
 *  根据扩展属性中 VariablesEnum 类型的数据生成，存储 key=value 格式的自定义参数
 */
export type FlowTaskVoVarList = { [key: string]: string };

/**
 * 流程任务视图对象。
 */
export interface FlowTaskVo {
  /** 是否为申请人节点 */
  applyNode?: boolean;
  /** 办理人ids */
  assigneeIds?: string;
  /** 办理人名称 */
  assigneeNames?: string;
  /** 业务编码 */
  businessCode?: string;
  /** 业务id */
  businessId?: string;
  /** 业务标题 */
  businessTitle?: string;
  /** 按钮权限 */
  buttonList?: ButtonPermissionVo[];
  /** 流程分类id */
  category?: string;
  /** 流程分类名称 */
  categoryName?: string;
  /**
   * 抄送对象 ID 集合
   *  <p>
   *  根据扩展属性中 CopySettingEnum 类型的数据生成，存储需要抄送的对象 ID
   */
  copyList?: FlowCopyVo[];
  /** 申请人id */
  createBy?: string;
  /** 申请人名称 */
  createByName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 对应flow_definition表的id */
  definitionId?: number;
  /** 删除标记 */
  delFlag?: string;
  /** 流程定义编码 */
  flowCode?: string;
  /** 流程定义名称 */
  flowName?: string;
  /** 流程状态 */
  flowStatus?: string;
  /** 流程状态 */
  flowStatusName?: string;
  /** 审批表单是否自定义（Y是 N否） */
  formCustom?: string;
  /** 审批表单 */
  formPath?: string;
  /** 任务ID。 */
  id?: number;
  /** 流程实例表id */
  instanceId?: number;
  /** 节点编码 */
  nodeCode?: string;
  /** 节点名称 */
  nodeName?: string;
  /** 流程签署比例值 大于0为票签，会签 */
  nodeRatio?: string;
  /** 节点类型（0开始节点 1中间节点 2结束节点 3互斥网关 4并行网关） */
  nodeType?: number;
  /** 权限标识 permissionFlag的list形式 */
  permissionList?: string[];
  /** 抄送人id */
  processedBy?: string;
  /** 抄送人名称 */
  processedByName?: string;
  /** 办理人类型 */
  type?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 流程用户列表 */
  userList?: User[];
  /**
   * 自定义参数 Map
   *  <p>
   *  根据扩展属性中 VariablesEnum 类型的数据生成，存储 key=value 格式的自定义参数
   */
  varList?: FlowTaskVoVarList;
  /** 流程版本号 */
  version?: string;
}

/**
 * 终止任务请求对象
 */
export interface FlowTerminationBo {
  /** 终止意见 */
  comment?: string;
  /** 任务 ID */
  taskId?: number;
}

/**
 * 流程变量参数
 */
export interface FlowUrgeTaskBo {
  /** 催办内容 */
  message?: string;
  /** 消息类型 */
  messageType?: string[];
  /** 任务id */
  taskIdList?: number[];
}

/**
 * 流程变量参数
 */
export interface FlowVariableBo {
  /** 流程实例 ID */
  instanceId?: number;
  /** 变量键 */
  key?: string;
  /** 变量值 */
  value?: string;
}

/**
 * 请求参数
 */
export type GenTableParams = { [key: string]: unknown };

/**
 * 代码生成业务字段表 gen_table_column
 */
export interface GenTableColumn {
  /** 获取首字母大写后的 Java 字段名。 */
  capJavaField?: string;
  /** 列描述 */
  columnComment?: string;
  /** 编号 */
  columnId?: number;
  /** 获取适合界面展示的字段注释，去除括号内的枚举说明。 */
  columnLabel?: string;
  /** 列名称 */
  columnName?: string;
  /** 列类型 */
  columnType?: string;
  /** 创建者 */
  createBy?: number;
  /** 创建部门 */
  createDept?: number;
  /** 创建时间 */
  createTime?: string;
  /** 是否为日期范围查询字段。 */
  dateRangeQuery?: boolean;
  /** 判断当前列是否属于字典控件列。 */
  dictColumn?: boolean;
  /** 字典类型 */
  dictType?: string;
  /** 判断当前列是否参与编辑。 */
  edit?: boolean;
  /** 显示类型（input文本框、textarea文本域、select下拉框、checkbox复选框、radio单选框、datetime日期控件、image图片上传控件、upload文件上传控件、editor富文本控件） */
  htmlType?: string;
  /** 判断当前列是否为自增列。 */
  increment?: boolean;
  /** 判断当前列是否参与新增。 */
  insert?: boolean;
  /** 是否编辑字段（1是） */
  isEdit?: string;
  /** 是否自增（1是） */
  isIncrement?: string;
  /** 是否为插入字段（1是） */
  isInsert?: string;
  /** 是否列表字段（1是） */
  isList?: string;
  /** 是否主键（1是） */
  isPk?: string;
  /** 是否查询字段（1是） */
  isQuery?: string;
  /** 是否必填（1是） */
  isRequired?: string;
  /**
   * JAVA字段名
   * @minLength 1
   */
  javaField: string;
  /** JAVA类型 */
  javaType?: string;
  /** 判断当前列是否参与列表展示。 */
  list?: boolean;
  /** 判断当前列是否需要显式声明 MP 字段映射。 */
  needTableField?: boolean;
  /** 判断当前字段是否为数值类型。 */
  numberType?: boolean;
  /** 判断当前列是否为主键列。 */
  pk?: boolean;
  /** 判断当前列是否参与查询条件。 */
  query?: boolean;
  /** 查询方式（EQ等于、NE不等于、GT大于、LT小于、LIKE模糊、BETWEEN范围） */
  queryType?: string;
  /** 判断当前列是否必填。 */
  required?: boolean;
  /** 排序 */
  sort?: number;
  /** 判断当前列是否为基类公共字段。 */
  superColumn?: boolean;
  /** 获取开关启用值的前端字面量。 */
  switchActiveValue?: string;
  /** 获取开关停用值的前端字面量。 */
  switchInactiveValue?: string;
  /** 归属表编号 */
  tableId?: number;
  /** 获取 TypeScript 字段类型。 */
  tsType?: string;
  /** 更新者 */
  updateBy?: number;
  /** 更新时间 */
  updateTime?: string;
  /** 判断当前列是否属于生成页面需要保留的白名单字段。 */
  usableColumn?: boolean;
}

/**
 * 业务表 gen_table
 */
export interface GenTable {
  /**
   * 生成业务名
   * @minLength 1
   */
  businessName: string;
  /**
   * 实体类名称(首字母大写)
   * @minLength 1
   */
  className: string;
  /** 表列信息 */
  columns?: GenTableColumn[];
  /** 创建者 */
  createBy?: number;
  /** 创建部门 */
  createDept?: number;
  /** 创建时间 */
  createTime?: string;
  /** 判断当前业务表是否采用普通 CRUD 模板。 */
  crud?: boolean;
  /**
   * 数据源名称
   * @minLength 1
   */
  dataName: string;
  /** 是否启用导出 */
  enableExport?: boolean;
  /** 是否启用排序调整 */
  enableSort?: boolean;
  /** 是否启用状态切换 */
  enableStatus?: boolean;
  /** 是否启用组合唯一校验 */
  enableUnique?: boolean;
  /** 前端模板类型，对应 fm 下的模板目录 */
  frontendType?: string;
  /**
   * 生成作者
   * @minLength 1
   */
  functionAuthor: string;
  /**
   * 生成功能名
   * @minLength 1
   */
  functionName: string;
  /** 菜单id列表 */
  menuIds?: number[];
  /**
   * 生成模块名
   * @minLength 1
   */
  moduleName: string;
  /** 其它生成选项 */
  options?: string;
  /**
   * 生成包路径
   * @minLength 1
   */
  packageName: string;
  /** 请求参数 */
  params?: GenTableParams;
  /** 上级菜单ID字段 */
  parentMenuId?: number;
  /** 上级菜单名称字段 */
  parentMenuName?: string;
  /** 主键信息 */
  pkColumn?: GenTableColumn;
  /** 备注 */
  remark?: string;
  /** 排序字段 */
  sortField?: string;
  /** 状态字段 */
  statusField?: string;
  /**
   * 表描述
   * @minLength 1
   */
  tableComment: string;
  /** 编号 */
  tableId?: number;
  /**
   * 表名称
   * @minLength 1
   */
  tableName: string;
  /** 使用的模板（crud单表操作 tree树表操作） */
  tplCategory?: string;
  /** 判断当前业务表是否采用树表模板。 */
  tree?: boolean;
  /** 树祖级字段 */
  treeAncestorsField?: string;
  /** 树编码字段 */
  treeCode?: string;
  /** 树名称字段 */
  treeName?: string;
  /** 树排序字段 */
  treeOrderField?: string;
  /** 树父编码字段 */
  treeParentCode?: string;
  /** 树根节点值 */
  treeRootValue?: string;
  /** 组合唯一字段 */
  uniqueFields?: string[];
  /** 更新者 */
  updateBy?: number;
  /** 更新时间 */
  updateTime?: string;
}

export interface HandlerFeedBackDto {
  storageIds?: string[];
}

export interface HandlerQuery {
  beginTime?: string;
  endTime?: string;
  groupId?: string;
  handlerCode?: string;
  handlerName?: string;
  handlerType?: string;
  pageNum?: number;
  pageSize?: number;
}

export type _ImageContentMeta = { [key: string]: unknown };

export type ImageContent = Content & {
  _meta?: _ImageContentMeta;
  annotations?: Annotations;
  data?: string;
  mimeType?: string;
};

/**
 * 登录成功后的令牌信息返回对象。
 */
export interface LoginVo {
  /** 授权令牌 */
  access_token?: string;
  /** 应用id */
  client_id?: string;
  /** 授权令牌 access_token 的有效期 */
  expire_in?: number;
  /** 用户 openid */
  openid?: string;
  /** 刷新令牌 refresh_token 的有效期 */
  refresh_expire_in?: number;
  /** 刷新令牌 */
  refresh_token?: string;
  /** 令牌权限 */
  scope?: string;
}

export type _ResourceLinkMeta = { [key: string]: unknown };

export type ResourceLink = Content & {
  _meta?: _ResourceLinkMeta;
  annotations?: Annotations;
  description?: string;
  mimeType?: string;
  name?: string;
  size?: number;
  title?: string;
  uri?: string;
};

export type _TextContentMeta = { [key: string]: unknown };

export type TextContent = Content & {
  _meta?: _TextContentMeta;
  annotations?: Annotations;
  text?: string;
};

/**
 * MCP 工具调用结果。
 */
export interface McpToolCallResult {
  content?: (AudioContent | EmbeddedResource | ImageContent | ResourceLink | TextContent)[];
  error?: boolean;
  serverName?: string;
  structuredContent?: unknown;
}

/**
 * MCP 原始返回数据
 */
export type McpDemoHandleResultData = { [key: string]: McpToolCallResult };

/**
 * MCP 数据处理结果。
 */
export interface McpDemoHandleResult {
  /** MCP 原始返回数据 */
  data?: McpDemoHandleResultData;
  /** 是否已处理 */
  handled?: boolean;
  /** 数据来源类型 */
  sourceType?: string;
}

/**
 * MCP 资源读取结果。
 */
export interface McpResourceReadResult {
  contents?: (BlobResourceContents | TextResourceContents)[];
  serverName?: string;
}

/**
 * 角色菜单列表树信息
 */
export interface MenuTreeSelectVo {
  /** 选中菜单列表 */
  checkedKeys?: number[];
  /** 菜单下拉树结构列表 */
  menus?: TreeString[];
}

/**
 * 路由显示信息
 */
export interface MetaVo {
  /** 激活菜单 */
  activeMenu?: string;
  /** 设置该路由的图标，对应路径src/assets/icons/svg */
  icon?: string;
  /** 内链地址（http(s)://开头） */
  link?: string;
  /** 设置为true，则不会被 <keep-alive>缓存 */
  noCache?: boolean;
  /** 设置该路由在侧边栏和面包屑中展示的名字 */
  title?: string;
}

export interface OpenApiAgentIdentityRequest {
  agentId: number;
}

export interface OpenApiAgentQueryRequest {
  appId?: string;
  /** @minimum 1 */
  page?: number;
  /** @minimum 1 */
  size?: number;
}

export interface OpenApiAgentToolVO {
  description?: string;
  id?: number;
  name?: string;
}

export interface OpenApiAgentVO {
  avatar?: string;
  capabilities?: string[];
  createDt?: string;
  description?: string;
  greeting?: string;
  id?: number;
  isFeatured?: boolean;
  mcpEnabled?: boolean;
  mcpServers?: OpenApiAgentToolVO[];
  name?: string;
  presetQuestions?: string[];
  skillEnabled?: boolean;
  skills?: OpenApiAgentToolVO[];
  status?: number;
  subscribed?: boolean;
  updateDt?: string;
  viewCount?: number;
  webSearchEnabled?: boolean;
}

export interface OpenApiChatAttachmentRequest {
  resourceId: number;
  /** @minLength 1 */
  type: string;
}

export interface OpenApiChatRequest {
  agentId: number;
  attachments?: OpenApiChatAttachmentRequest[];
  /** @minLength 1 */
  content: string;
  /** @minLength 1 */
  conversationId: string;
  deepPlanEnabled?: boolean;
  disabledMcpServerIds?: number[];
  disabledSkillIds?: number[];
  /** @minLength 1 */
  openId: string;
  sid?: string;
  timeout?: number;
  webSearchEnabled?: boolean;
}

export interface OpenApiConversationUpdateTitleRequest {
  agentId: number;
  /** @minLength 1 */
  conversationId: string;
  /** @minLength 1 */
  openId: string;
  /** @minLength 1 */
  title: string;
}

export interface OpenApiConversationVO {
  agentId?: number;
  conversationId?: string;
  createDt?: string;
  title?: string;
  updateDt?: string;
}

export interface OpenApiCreateConversationRequest {
  agentId: number;
  /** @minLength 1 */
  openId: string;
  /** @minLength 1 */
  title: string;
}

export interface OpenApiEmbedTokenRequest {
  /** @minLength 1 */
  openId: string;
  trustedCredential?: string;
  /**
   * @minimum 60
   * @maximum 86400
   */
  ttlSeconds?: number;
}

export interface OpenApiEmbedTokenResponse {
  authHeader?: string;
  avatarUrl?: string;
  expiresAt?: string;
  nickname?: string;
  openId?: string;
  token?: string;
  tokenType?: string;
  ttlSeconds?: number;
}

export interface OpenApiMessageVO {
  content?: string;
  createDt?: string;
  role?: string;
  status?: number;
  thinking?: string;
}

export interface OpenApiResourceResponse {
  accessUrl?: string;
  bizId?: number;
  bizType?: string;
  createDt?: string;
  creatorId?: number;
  fileSize?: number;
  id?: number;
  mimeType?: string;
  originalName?: string;
  storageKey?: string;
  storageType?: string;
}

export interface OpenApiUserVO {
  avatarUrl?: string;
  created?: boolean;
  externalId?: string;
  nickname?: string;
  openId?: string;
}

/**
 * 分页查询实体类
 */
export interface PageQuery {
  /** 排序的方向desc或者asc */
  isAsc?: string;
  /** 排序列 */
  orderByColumn?: string;
  /** 当前页数 */
  pageNum?: number;
  /** 分页大小 */
  pageSize?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultFlowDefinitionVo {
  /** 列表数据 */
  rows?: FlowDefinitionVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultFlowHisTaskVo {
  /** 列表数据 */
  rows?: FlowHisTaskVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultFlowInstanceVo {
  /** 列表数据 */
  rows?: FlowInstanceVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultFlowSpelVo {
  /** 列表数据 */
  rows?: FlowSpelVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultFlowTaskVo {
  /** 列表数据 */
  rows?: FlowTaskVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultGenTable {
  /** 列表数据 */
  rows?: GenTable[];
  /** 总记录数 */
  total?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultGenTableColumn {
  /** 列表数据 */
  rows?: GenTableColumn[];
  /** 总记录数 */
  total?: number;
}

export interface PageResultListOpenApiAgentVO {
  data?: OpenApiAgentVO[];
  message?: string;
  page?: number;
  size?: number;
  status?: number;
  total?: number;
}

export interface PageResultListOpenApiConversationVO {
  data?: OpenApiConversationVO[];
  message?: string;
  page?: number;
  size?: number;
  status?: number;
  total?: number;
}

/**
 * 授权管理视图对象 sys_client
 */
export interface SysClientVo {
  /** 允许访问路径 */
  accessPath?: string;
  /** 允许访问路径列表 */
  accessPathList?: string[];
  /** token活跃超时时间 */
  activeTimeout?: number;
  /** 客户端id */
  clientId?: string;
  /** 客户端key */
  clientKey?: string;
  /** 客户端秘钥 */
  clientSecret?: string;
  /** 设备类型 */
  deviceType?: string;
  /** 授权类型 */
  grantType?: string;
  /** 授权类型 */
  grantTypeList?: string[];
  /** id */
  id?: number;
  /** IP白名单 */
  ipWhitelist?: string;
  /** IP白名单列表 */
  ipWhitelistList?: string[];
  /** 状态（0正常 1停用） */
  status?: string;
  /** token固定超时时间 */
  timeout?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysClientVo {
  /** 列表数据 */
  rows?: SysClientVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 参数配置视图对象 sys_config
 */
export interface SysConfigVo {
  /** 参数主键 */
  configId?: number;
  /** 参数键名 */
  configKey?: string;
  /** 参数名称 */
  configName?: string;
  /** 系统内置（Y是 N否） */
  configType?: string;
  /** 参数键值 */
  configValue?: string;
  /** 创建时间 */
  createTime?: string;
  /** 备注 */
  remark?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysConfigVo {
  /** 列表数据 */
  rows?: SysConfigVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 字典数据视图对象 sys_dict_data
 */
export interface SysDictDataVo {
  /** 创建时间 */
  createTime?: string;
  /** 样式属性（其他样式扩展） */
  cssClass?: string;
  /** 字典编码 */
  dictCode?: number;
  /** 字典标签 */
  dictLabel?: string;
  /** 字典排序 */
  dictSort?: number;
  /** 字典类型 */
  dictType?: string;
  /** 字典键值 */
  dictValue?: string;
  /** 是否默认（Y是 N否） */
  isDefault?: string;
  /** 表格回显样式 */
  listClass?: string;
  /** 备注 */
  remark?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysDictDataVo {
  /** 列表数据 */
  rows?: SysDictDataVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 字典类型视图对象 sys_dict_type
 */
export interface SysDictTypeVo {
  /** 创建时间 */
  createTime?: string;
  /** 字典主键 */
  dictId?: number;
  /** 字典名称 */
  dictName?: string;
  /** 字典类型 */
  dictType?: string;
  /** 备注 */
  remark?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysDictTypeVo {
  /** 列表数据 */
  rows?: SysDictTypeVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 系统访问记录视图对象 sys_login_info
 */
export interface SysLoginInfoVo {
  /** 浏览器类型 */
  browser?: string;
  /** 客户端 */
  clientKey?: string;
  /** 设备类型 */
  deviceType?: string;
  /** 访问ID */
  infoId?: number;
  /** 登录IP地址 */
  ipaddr?: string;
  /** 登录地点 */
  loginLocation?: string;
  /** 访问时间 */
  loginTime?: string;
  /** 提示消息 */
  msg?: string;
  /** 操作系统 */
  os?: string;
  /** 登录状态（0成功 1失败） */
  status?: string;
  /** 用户账号 */
  userName?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysLoginInfoVo {
  /** 列表数据 */
  rows?: SysLoginInfoVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 通知公告视图对象 sys_notice
 */
export interface SysNoticeVo {
  /** 创建者 */
  createBy?: number;
  /** 创建人名称 */
  createByName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 公告内容 */
  noticeContent?: string;
  /** 公告ID */
  noticeId?: number;
  /** 公告标题 */
  noticeTitle?: string;
  /** 公告类型（1通知 2公告） */
  noticeType?: string;
  /** 备注 */
  remark?: string;
  /** 公告状态（0正常 1关闭） */
  status?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysNoticeVo {
  /** 列表数据 */
  rows?: SysNoticeVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 操作日志记录视图对象 sys_oper_log
 */
export interface SysOperLogVo {
  /** 浏览器类型 */
  browser?: string;
  /** 业务类型（0其它 1新增 2修改 3删除） */
  businessType?: number;
  /** 业务类型数组 */
  businessTypes?: number[];
  /** 客户端 */
  clientKey?: string;
  /** 消耗时间 */
  costTime?: number;
  /** 操作部门ID */
  deptId?: number;
  /** 部门名称 */
  deptName?: string;
  /** 设备类型 */
  deviceType?: string;
  /** 错误消息 */
  errorMsg?: string;
  /** 返回参数 */
  jsonResult?: string;
  /** 方法名称 */
  method?: string;
  /** 日志主键 */
  operId?: number;
  /** 主机地址 */
  operIp?: string;
  /** 操作地点 */
  operLocation?: string;
  /** 操作人员 */
  operName?: string;
  /** 请求参数 */
  operParam?: string;
  /** 操作时间 */
  operTime?: string;
  /** 请求URL */
  operUrl?: string;
  /** 操作类别（0其它 1后台用户 2手机端用户） */
  operatorType?: number;
  /** 操作系统 */
  os?: string;
  /** 请求方式 */
  requestMethod?: string;
  /** 操作状态（0正常 1异常） */
  status?: number;
  /** 模块标题 */
  title?: string;
  /** 操作用户ID */
  userId?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysOperLogVo {
  /** 列表数据 */
  rows?: SysOperLogVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 对象存储配置视图对象 sys_oss_config
 */
export interface SysOssConfigVo {
  /** accessKey */
  accessKey?: string;
  /** 桶权限类型(0private 1public 2custom) */
  accessPolicy?: string;
  /** 桶名称 */
  bucketName?: string;
  /** 配置key */
  configKey?: string;
  /** 自定义域名 */
  domainUrl?: string;
  /** 访问站点 */
  endpoint?: string;
  /** 扩展字段 */
  ext1?: string;
  /** 是否https（Y=是,N=否） */
  isHttps?: string;
  /** 主键 */
  ossConfigId?: number;
  /** 前缀 */
  prefix?: string;
  /** 域 */
  region?: string;
  /** 备注 */
  remark?: string;
  /** 秘钥 */
  secretKey?: string;
  /** 是否默认（Y=是,N=否） */
  status?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysOssConfigVo {
  /** 列表数据 */
  rows?: SysOssConfigVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * OSS对象存储视图对象 sys_oss
 */
export interface SysOssVo {
  /** 上传人 */
  createBy?: number;
  /** 上传人名称 */
  createByName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 扩展字段 */
  ext1?: string;
  /** 文件名 */
  fileName?: string;
  /** 文件后缀名 */
  fileSuffix?: string;
  /** 原名 */
  originalName?: string;
  /** 对象存储主键 */
  ossId?: number;
  /** 服务商 */
  service?: string;
  /** URL地址 */
  url?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysOssVo {
  /** 列表数据 */
  rows?: SysOssVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 岗位信息视图对象 sys_post
 */
export interface SysPostVo {
  /** 创建时间 */
  createTime?: string;
  /** 部门id */
  deptId?: number;
  /** 部门名 */
  deptName?: string;
  /** 岗位类别编码 */
  postCategory?: string;
  /** 岗位编码 */
  postCode?: string;
  /** 岗位ID */
  postId?: number;
  /** 岗位名称 */
  postName?: string;
  /** 显示顺序 */
  postSort?: number;
  /** 备注 */
  remark?: string;
  /** 状态（0正常 1停用） */
  status?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysPostVo {
  /** 列表数据 */
  rows?: SysPostVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 角色信息视图对象 sys_role
 */
export interface SysRoleVo {
  /** 创建时间 */
  createTime?: string;
  /** 数据范围（1：全部数据权限 2：自定数据权限 3：本部门数据权限 4：本部门及以下数据权限 5：仅本人数据权限 6：部门及以下或本人数据权限） */
  dataScope?: string;
  /** 部门树选择项是否关联显示 */
  deptCheckStrictly?: boolean;
  /** 用户是否存在此角色标识 默认不存在 */
  flag?: boolean;
  /** 菜单树选择项是否关联显示 */
  menuCheckStrictly?: boolean;
  /** 备注 */
  remark?: string;
  /** 角色ID */
  roleId?: number;
  /** 角色权限字符串 */
  roleKey?: string;
  /** 角色名称 */
  roleName?: string;
  /** 显示顺序 */
  roleSort?: number;
  /** 角色状态（0正常 1停用） */
  status?: string;
  /** 判断当前角色是否为超级管理员角色。 */
  superAdmin?: boolean;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysRoleVo {
  /** 列表数据 */
  rows?: SysRoleVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 当前在线会话
 */
export interface SysUserOnline {
  /** 浏览器类型 */
  browser?: string;
  /** 客户端 */
  clientKey?: string;
  /** 部门名称 */
  deptName?: string;
  /** 设备类型 */
  deviceType?: string;
  /** 登录IP地址 */
  ipaddr?: string;
  /** 登录地址 */
  loginLocation?: string;
  /** 登录时间 */
  loginTime?: number;
  /** 操作系统 */
  os?: string;
  /** 会话编号 */
  tokenId?: string;
  /** 用户账号 */
  userName?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysUserOnline {
  /** 列表数据 */
  rows?: SysUserOnline[];
  /** 总记录数 */
  total?: number;
}

/**
 * 用户信息视图对象 sys_user
 */
export interface SysUserVo {
  /** 头像 OSS ID */
  avatar?: number;
  /** 头像地址 */
  avatarUrl?: string;
  /** 创建时间 */
  createTime?: string;
  /** 部门ID */
  deptId?: number;
  /** 部门名 */
  deptName?: string;
  /** 用户邮箱 */
  email?: string;
  /** 用户性别（0男 1女 2未知） */
  gender?: string;
  /** 最后登录时间 */
  loginDate?: string;
  /** 最后登录IP */
  loginIp?: string;
  /** 用户昵称 */
  nickName?: string;
  /** 手机号码 */
  phoneNumber?: string;
  /** 岗位组 */
  postIds?: number[];
  /** 备注 */
  remark?: string;
  /** 数据权限 当前角色ID */
  roleId?: number;
  /** 角色组 */
  roleIds?: number[];
  /** 角色对象 */
  roles?: SysRoleVo[];
  /** 账号状态（0正常 1停用） */
  status?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 用户ID */
  userId?: number;
  /** 用户账号 */
  userName?: string;
  /** 用户类型（sys_user系统用户） */
  userType?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultSysUserVo {
  /** 列表数据 */
  rows?: SysUserVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 测试单表视图对象 test_demo
 */
export interface TestDemoVo {
  /** 创建人 */
  createBy?: number;
  /** 创建人账号 */
  createByName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 部门id */
  deptId?: number;
  /** 主键 */
  id?: number;
  /** 排序号 */
  orderNum?: number;
  /** key键 */
  testKey?: string;
  /** 更新人 */
  updateBy?: number;
  /** 更新人账号 */
  updateByName?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 用户id */
  userId?: number;
  /** 值 */
  value?: string;
  /** 版本 */
  version?: number;
}

/**
 * 表格分页数据对象
 */
export interface PageResultTestDemoVo {
  /** 列表数据 */
  rows?: TestDemoVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 请假视图对象 test_leave
 */
export interface TestLeaveVo {
  /** 申请编号 */
  applyCode?: string;
  /** 结束时间 */
  endDate?: string;
  /** 主键 */
  id?: number;
  /** 请假天数 */
  leaveDays?: number;
  /** 请假类型 */
  leaveType?: string;
  /** 备注 */
  remark?: string;
  /** 开始时间 */
  startDate?: string;
  /** 状态 */
  status?: string;
}

/**
 * 表格分页数据对象
 */
export interface PageResultTestLeaveVo {
  /** 列表数据 */
  rows?: TestLeaveVo[];
  /** 总记录数 */
  total?: number;
}

/**
 * 用户信息视图对象 sys_user
 */
export interface ProfileUserVo {
  /** 头像 OSS ID */
  avatar?: number;
  /** 头像地址 */
  avatarUrl?: string;
  /** 部门ID */
  deptId?: number;
  /** 部门名 */
  deptName?: string;
  /** 用户邮箱 */
  email?: string;
  /** 用户性别（0男 1女 2未知） */
  gender?: string;
  /** 最后登录时间 */
  loginDate?: string;
  /** 最后登录IP */
  loginIp?: string;
  /** 用户昵称 */
  nickName?: string;
  /** 手机号码 */
  phoneNumber?: string;
  /** 用户ID */
  userId?: number;
  /** 用户账号 */
  userName?: string;
  /** 用户类型（sys_user系统用户） */
  userType?: string;
}

/**
 * 用户个人信息
 */
export interface ProfileVo {
  /** 用户所属岗位组 */
  postGroup?: string;
  /** 用户所属角色组 */
  roleGroup?: string;
  /** 用户信息 */
  user?: ProfileUserVo;
}

/**
 * 响应信息主体
 */
export interface RBoolean {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: boolean;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RCacheListInfoVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: CacheListInfoVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RCaptchaVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: CaptchaVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RDefinition {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: Definition;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RDeptTreeSelectVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: DeptTreeSelectVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RFlowCategoryVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: FlowCategoryVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RFlowInstanceVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: FlowInstanceVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RFlowSpelVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: FlowSpelVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RFlowTaskVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: FlowTaskVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListFlowCategoryVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: FlowCategoryVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListFlowNode {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: FlowNode[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListNode {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: Node[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 路由配置信息
 */
export interface RouterVo {
  /** 当你一个路由下面的 children 声明的路由大于1个时，自动会变成嵌套的模式--如组件页面 */
  alwaysShow?: boolean;
  /** 子路由 */
  children?: RouterVo[];
  /** 组件地址 */
  component?: string;
  /** 扩展字段 */
  ext?: string;
  /** 是否隐藏路由，当设置 true 的时候该路由不会再侧边栏出现 */
  hidden?: boolean;
  /** 其他元素 */
  meta?: MetaVo;
  /** 路由名字 */
  name?: string;
  /** 路由地址 */
  path?: string;
  /** 路由参数：如 {"id": 1, "name": "ry"} */
  query?: string;
  /** 重定向地址，当设置 noRedirect 的时候该路由在面包屑导航中不可被点击 */
  redirect?: string;
}

/**
 * 响应信息主体
 */
export interface RListRouterVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: RouterVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 部门视图对象 sys_dept
 */
export interface SysDeptVo {
  /** 祖级列表 */
  ancestors?: string;
  /** 子部门 */
  children?: SysDeptVo[];
  /** 创建时间 */
  createTime?: string;
  /** 部门类别编码 */
  deptCategory?: string;
  /** 部门id */
  deptId?: number;
  /** 部门名称 */
  deptName?: string;
  /** 邮箱 */
  email?: string;
  /** 负责人ID */
  leader?: number;
  /** 负责人 */
  leaderName?: string;
  /** 显示顺序 */
  orderNum?: number;
  /** 父部门id */
  parentId?: number;
  /** 父部门名称 */
  parentName?: string;
  /** 联系电话 */
  phone?: string;
  /** 部门状态（0正常 1停用） */
  status?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysDeptVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysDeptVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysDictDataVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysDictDataVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysDictTypeVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysDictTypeVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 菜单权限视图对象 sys_menu
 */
export interface SysMenuVo {
  /** 激活菜单路径 */
  activeMenu?: string;
  /** 子菜单 */
  children?: SysMenuVo[];
  /** 组件路径 */
  component?: string;
  /** 创建部门 */
  createDept?: number;
  /** 创建时间 */
  createTime?: string;
  /** 扩展字段 */
  ext?: string;
  /** 菜单图标 */
  icon?: string;
  /** 是否缓存（Y缓存 N不缓存） */
  isCache?: string;
  /** 是否为外链（Y是 N否） */
  isFrame?: string;
  /** 菜单ID */
  menuId?: number;
  /** 菜单名称 */
  menuName?: string;
  /** 菜单类型（M目录 C菜单 F按钮） */
  menuType?: string;
  /** 显示顺序 */
  orderNum?: number;
  /** 父菜单ID */
  parentId?: number;
  /** 路由地址 */
  path?: string;
  /** 权限标识 */
  perms?: string;
  /** 路由参数 */
  queryParam?: string;
  /** 备注 */
  remark?: string;
  /** 菜单状态（0正常 1停用） */
  status?: string;
  /** 显示状态（0显示 1隐藏） */
  visible?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysMenuVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysMenuVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysOssVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysOssVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysPostVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysPostVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysRoleVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysRoleVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 社会化关系视图对象 sys_social
 */
export interface SysSocialVo {
  /** 平台的授权信息，部分平台可能没有 */
  accessCode?: string;
  /** 用户的授权令牌 */
  accessToken?: string;
  /** 的唯一ID */
  authId?: string;
  /** 授权的第三方头像地址 */
  avatar?: string;
  /** 用户的授权code，部分平台可能没有 */
  code?: string;
  /** 创建时间 */
  createTime?: string;
  /** 授权的第三方邮箱 */
  email?: string;
  /** 用户的授权令牌的有效期，部分平台可能没有 */
  expireIn?: number;
  /** 主键 */
  id?: number;
  /** id token，部分平台可能没有 */
  idToken?: string;
  /** 小米平台用户的附带属性，部分平台可能没有 */
  macAlgorithm?: string;
  /** 小米平台用户的附带属性，部分平台可能没有 */
  macKey?: string;
  /** 授权的第三方昵称 */
  nickName?: string;
  /** Twitter平台用户的附带属性，部分平台可能没有 */
  oauthToken?: string;
  /** Twitter平台用户的附带属性，部分平台可能没有 */
  oauthTokenSecret?: string;
  /** 用户的 open id */
  openId?: string;
  /** 刷新令牌，部分平台可能没有 */
  refreshToken?: string;
  /** 授予的权限，部分平台可能没有 */
  scope?: string;
  /** 用户来源 */
  source?: string;
  /** 个别平台的授权信息，部分平台可能没有 */
  tokenType?: string;
  /** 用户的 unionid */
  unionId?: string;
  /** 用户ID */
  userId?: number;
  /** 授权的第三方账号 */
  userName?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysSocialVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysSocialVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListSysUserVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysUserVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 测试树表视图对象 test_tree
 */
export interface TestTreeVo {
  /** 创建时间 */
  createTime?: string;
  /** 部门id */
  deptId?: number;
  /** 主键 */
  id?: number;
  /** 父id */
  parentId?: number;
  /** 树节点名 */
  treeName?: string;
  /** 用户id */
  userId?: number;
}

/**
 * 响应信息主体
 */
export interface RListTestTreeVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: TestTreeVo[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RListTreeString {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: TreeString[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 用户
 */
export interface UserDTO {
  /** 创建时间 */
  createTime?: string;
  /** 部门ID */
  deptId?: number;
  /** 用户邮箱 */
  email?: string;
  /** 用户性别（0男 1女 2未知） */
  gender?: string;
  /** 用户昵称 */
  nickName?: string;
  /** 手机号码 */
  phoneNumber?: string;
  /** 账号状态（0正常 1停用） */
  status?: string;
  /** 用户ID */
  userId?: number;
  /** 用户账号 */
  userName?: string;
  /** 用户类型（sys_user系统用户） */
  userType?: string;
}

/**
 * 响应信息主体
 */
export interface RListUserDTO {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: UserDTO[];
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RLoginVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: LoginVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应业务数据
 */
export type RMapStringListStringData = { [key: string]: string[] };

/**
 * 响应信息主体
 */
export interface RMapStringListString {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: RMapStringListStringData;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应业务数据
 */
export type RMapStringMcpResourceReadResultData = { [key: string]: McpResourceReadResult };

/**
 * 响应信息主体
 */
export interface RMapStringMcpResourceReadResult {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: RMapStringMcpResourceReadResultData;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应业务数据
 */
export type RMapStringObjectData = { [key: string]: unknown };

/**
 * 响应信息主体
 */
export interface RMapStringObject {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: RMapStringObjectData;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应业务数据
 */
export type RMapStringStringData = { [key: string]: string };

/**
 * 响应信息主体
 */
export interface RMapStringString {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: RMapStringStringData;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 测试加密字段实体。
 */
export interface TestDemoEncrypt {
  /** 创建者 */
  createBy?: number;
  /** 创建部门 */
  createDept?: number;
  /** 创建时间 */
  createTime?: string;
  /** 删除标志 */
  delFlag?: number;
  /** 部门id */
  deptId?: number;
  /** 主键 */
  id?: number;
  /** 排序号 */
  orderNum?: number;
  /** key键 */
  testKey?: string;
  /** 更新者 */
  updateBy?: number;
  /** 更新时间 */
  updateTime?: string;
  /** 用户id */
  userId?: number;
  /** 值 */
  value?: string;
  /** 版本 */
  version?: number;
}

/**
 * 响应业务数据
 */
export type RMapStringTestDemoEncryptData = { [key: string]: TestDemoEncrypt };

/**
 * 响应信息主体
 */
export interface RMapStringTestDemoEncrypt {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: RMapStringTestDemoEncryptData;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RMcpDemoHandleResult {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: McpDemoHandleResult;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RMenuTreeSelectVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: MenuTreeSelectVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RObject {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: unknown;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface ROpenApiUserVO {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: OpenApiUserVO;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultFlowDefinitionVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultFlowDefinitionVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultFlowHisTaskVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultFlowHisTaskVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultFlowInstanceVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultFlowInstanceVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultFlowSpelVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultFlowSpelVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultFlowTaskVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultFlowTaskVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultGenTable {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultGenTable;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultGenTableColumn {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultGenTableColumn;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysClientVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysClientVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysConfigVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysConfigVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysDictDataVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysDictDataVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysDictTypeVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysDictTypeVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysLoginInfoVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysLoginInfoVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysNoticeVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysNoticeVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysOperLogVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysOperLogVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysOssConfigVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysOssConfigVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysOssVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysOssVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysPostVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysPostVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysRoleVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysRoleVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysUserOnline {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysUserOnline;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultSysUserVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultSysUserVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultTestDemoVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultTestDemoVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RPageResultTestLeaveVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: PageResultTestLeaveVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RProfileVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: ProfileVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 启动流程后的返回结果对象。
 */
export interface StartProcessReturnDTO {
  /** 流程实例 ID */
  processInstanceId?: number;
  /** 首个任务 ID */
  taskId?: number;
}

/**
 * 响应信息主体
 */
export interface RStartProcessReturnDTO {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: StartProcessReturnDTO;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RString {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: string;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysClientVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysClientVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysConfigVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysConfigVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysDeptVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysDeptVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysDictDataVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysDictDataVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysDictTypeVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysDictTypeVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysMenuVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysMenuVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 消息记录视图对象 sys_message
 */
export interface SysMessageVo {
  /** 消息分组 */
  category?: string;
  /** 详细内容 */
  content?: string;
  /** 创建时间 */
  createTime?: string;
  /** 扩展数据 */
  data?: unknown;
  /** 摘要消息 */
  message?: string;
  /** 消息ID */
  messageId?: number;
  /** 前端跳转路径 */
  path?: string;
  /** 消息来源 */
  source?: string;
  /** 标题 */
  title?: string;
  /** 消息类型 */
  type?: string;
}

/**
 * 消息盒子视图对象
 */
export interface SysMessageBoxVo {
  /** 通知公告消息 */
  noticeList?: SysMessageVo[];
  /** 系统消息 */
  systemList?: SysMessageVo[];
  /** 工作流消息 */
  workflowList?: SysMessageVo[];
}

/**
 * 响应信息主体
 */
export interface RSysMessageBoxVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysMessageBoxVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysNoticeVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysNoticeVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysOssConfigVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysOssConfigVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * OSS 上传响应对象。
 */
export interface SysOssUploadVo {
  /** 原始文件名 */
  fileName?: string;
  /** OSS 对象 ID */
  ossId?: string;
  /** 文件访问地址 */
  url?: string;
}

/**
 * 响应信息主体
 */
export interface RSysOssUploadVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysOssUploadVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysPostVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysPostVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RSysRoleVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysRoleVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 用户信息
 */
export interface SysUserInfoVo {
  /** 岗位ID列表 */
  postIds?: number[];
  /** 岗位列表 */
  posts?: SysPostVo[];
  /** 角色ID列表 */
  roleIds?: number[];
  /** 角色列表 */
  roles?: SysRoleVo[];
  /** 用户信息 */
  user?: SysUserVo;
}

/**
 * 响应信息主体
 */
export interface RSysUserInfoVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: SysUserInfoVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RTestDemoVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: TestDemoVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 国际化 Bean 校验测试对象。
 */
export interface TestI18nBo {
  /** 年龄。 */
  age: number;
  /**
   * 名称。
   * @minLength 1
   */
  name: string;
}

/**
 * 响应信息主体
 */
export interface RTestI18nBo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: TestI18nBo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RTestLeaveVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: TestLeaveVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 脱敏测试对象。
 */
export interface TestSensitive {
  /** 地址 */
  address?: string;
  /** 银行卡 */
  bankCard?: string;
  /** 邮箱 */
  email?: string;
  /** 身份证 */
  idCard?: string;
  /** 电话 */
  phone?: string;
}

/**
 * 响应信息主体
 */
export interface RTestSensitive {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: TestSensitive;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RTestTreeVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: TestTreeVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 登录用户信息
 */
export interface UserInfoVo {
  /** 菜单权限 */
  permissions?: string[];
  /** 角色权限 */
  roles?: string[];
  /** 用户基本信息 */
  user?: SysUserVo;
}

/**
 * 响应信息主体
 */
export interface RUserInfoVo {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: UserInfoVo;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 响应信息主体
 */
export interface RVoid {
  /** 响应状态码 */
  code?: number;
  /** 响应业务数据 */
  data?: unknown;
  /** 响应提示信息 */
  msg?: string;
}

/**
 * 用户注册对象
 */
export interface RegisterBody {
  /**
   * 客户端id
   * @minLength 1
   */
  clientId: string;
  /** 验证码 */
  code?: string;
  /**
   * 授权类型
   * @minLength 1
   */
  grantType: string;
  /**
   * 用户密码
   * @minLength 1
   */
  password: string;
  /** 用户类型 */
  userType?: string;
  /**
   * 用户名
   * @minLength 1
   */
  username: string;
  /** 验证码唯一标识。 */
  uuid?: string;
}

export interface ResultListOpenApiAgentVO {
  data?: OpenApiAgentVO[];
  message?: string;
  status?: number;
}

export interface ResultListOpenApiMessageVO {
  data?: OpenApiMessageVO[];
  message?: string;
  status?: number;
}

export type ResultMapStringObjectData = { [key: string]: unknown };

export interface ResultMapStringObject {
  data?: ResultMapStringObjectData;
  message?: string;
  status?: number;
}

export interface ResultOpenApiAgentVO {
  data?: OpenApiAgentVO;
  message?: string;
  status?: number;
}

export interface ResultOpenApiConversationVO {
  data?: OpenApiConversationVO;
  message?: string;
  status?: number;
}

export interface ResultOpenApiEmbedTokenResponse {
  data?: OpenApiEmbedTokenResponse;
  message?: string;
  status?: number;
}

export interface ResultOpenApiResourceResponse {
  data?: OpenApiResourceResponse;
  message?: string;
  status?: number;
}

export interface ResultVoid {
  data?: unknown;
  message?: string;
  status?: number;
}

export interface ServerSentEventString {}

/**
 * 第三方平台登录绑定请求对象。
 */
export interface SocialLoginBody {
  /**
   * 客户端id
   * @minLength 1
   */
  clientId: string;
  /** 验证码 */
  code?: string;
  /**
   * 授权类型
   * @minLength 1
   */
  grantType: string;
  /**
   * 第三方登录code
   * @minLength 1
   */
  socialCode: string;
  /**
   * 第三方登录socialState
   * @minLength 1
   */
  socialState: string;
  /**
   * 第三方登录平台
   * @minLength 1
   */
  source: string;
  /** 验证码唯一标识。 */
  uuid?: string;
}

export interface SseEmitter {
  timeout?: number;
}

/**
 * 流程变量，前端会提交一个元素{'entity': {业务详情数据对象}}
 */
export type StartProcessBoVariables = { [key: string]: unknown };

/**
 * 启动流程对象
 */
export interface StartProcessBo {
  /** 流程业务扩展信息 */
  bizExt?: FlowInstanceBizExt;
  /**
   * 业务唯一值id
   * @minLength 1
   */
  businessId: string;
  /**
   * 流程定义编码
   * @minLength 1
   */
  flowCode: string;
  /** 办理人(可不填 用于覆盖当前节点办理人) */
  handler?: string;
  /** 流程变量，前端会提交一个元素{'entity': {业务详情数据对象}} */
  variables?: StartProcessBoVariables;
}

/**
 * 授权管理业务对象 sys_client
 */
export interface SysClientBo {
  /** 允许访问路径 */
  accessPath?: string;
  /** 允许访问路径列表 */
  accessPathList?: string[];
  /** token活跃超时时间 */
  activeTimeout?: number;
  /** 客户端id */
  clientId?: string;
  /**
   * 客户端key
   * @minLength 1
   */
  clientKey: string;
  /**
   * 客户端秘钥
   * @minLength 1
   */
  clientSecret: string;
  /** 设备类型 */
  deviceType?: string;
  /** 授权类型 */
  grantType?: string;
  /** 授权类型 */
  grantTypeList: string[];
  /** id */
  id: number;
  /** IP白名单 */
  ipWhitelist?: string;
  /** IP白名单列表 */
  ipWhitelistList?: string[];
  /** 状态（0正常 1停用） */
  status?: string;
  /** token固定超时时间 */
  timeout?: number;
}

/**
 * 请求参数
 */
export type SysConfigBoParams = { [key: string]: unknown };

/**
 * 参数配置业务对象 sys_config
 */
export interface SysConfigBo {
  /** 参数主键 */
  configId?: number;
  /**
   * 参数键名
   * @minLength 0
   * @maxLength 100
   */
  configKey: string;
  /**
   * 参数名称
   * @minLength 0
   * @maxLength 100
   */
  configName: string;
  /** 系统内置（Y是 N否） */
  configType?: string;
  /**
   * 参数键值
   * @minLength 0
   * @maxLength 500
   */
  configValue: string;
  /** 请求参数 */
  params?: SysConfigBoParams;
  /** 备注 */
  remark?: string;
}

/**
 * 请求参数
 */
export type SysDeptBoParams = { [key: string]: unknown };

/**
 * 部门业务对象 sys_dept
 */
export interface SysDeptBo {
  /** 归属部门id（部门树） */
  belongDeptId?: number;
  /**
   * 部门类别编码
   * @minLength 0
   * @maxLength 100
   */
  deptCategory?: string;
  /** 部门id */
  deptId?: number;
  /**
   * 部门名称
   * @minLength 0
   * @maxLength 30
   */
  deptName: string;
  /**
   * 邮箱
   * @minLength 0
   * @maxLength 50
   */
  email?: string;
  /** 负责人 */
  leader?: number;
  /** 显示顺序 */
  orderNum: number;
  /** 请求参数 */
  params?: SysDeptBoParams;
  /** 父部门ID */
  parentId?: number;
  /**
   * 联系电话
   * @minLength 0
   * @maxLength 11
   */
  phone?: string;
  /** 部门状态（0正常 1停用） */
  status?: string;
}

/**
 * 字典数据业务对象 sys_dict_data
 */
export interface SysDictDataBo {
  /** 创建部门 */
  createDept?: number;
  /**
   * 样式属性（其他样式扩展）
   * @minLength 0
   * @maxLength 100
   */
  cssClass?: string;
  /** 字典编码 */
  dictCode?: number;
  /**
   * 字典标签
   * @minLength 0
   * @maxLength 100
   */
  dictLabel: string;
  /** 字典排序 */
  dictSort?: number;
  /**
   * 字典类型
   * @minLength 0
   * @maxLength 100
   */
  dictType: string;
  /**
   * 字典键值
   * @minLength 0
   * @maxLength 100
   */
  dictValue: string;
  /** 是否默认（Y是 N否） */
  isDefault?: string;
  /** 表格回显样式 */
  listClass?: string;
  /** 备注 */
  remark?: string;
}

/**
 * 字典类型业务对象 sys_dict_type
 */
export interface SysDictTypeBo {
  /** 字典主键 */
  dictId?: number;
  /**
   * 字典名称
   * @minLength 0
   * @maxLength 100
   */
  dictName: string;
  /**
   * 字典类型
   * @minLength 0
   * @maxLength 100
   * @pattern ^[a-z][a-z0-9_]*$
   */
  dictType: string;
  /** 备注 */
  remark?: string;
}

/**
 * 请求参数
 */
export type SysLoginInfoBoParams = { [key: string]: unknown };

/**
 * 系统访问记录业务对象 sys_login_info
 */
export interface SysLoginInfoBo {
  /** 浏览器类型 */
  browser?: string;
  /** 客户端 */
  clientKey?: string;
  /** 设备类型 */
  deviceType?: string;
  /** 访问ID */
  infoId?: number;
  /** 登录IP地址 */
  ipaddr?: string;
  /** 登录地点 */
  loginLocation?: string;
  /** 访问时间 */
  loginTime?: string;
  /** 提示消息 */
  msg?: string;
  /** 操作系统 */
  os?: string;
  /** 请求参数 */
  params?: SysLoginInfoBoParams;
  /** 登录状态（0成功 1失败） */
  status?: string;
  /** 用户账号 */
  userName?: string;
}

/**
 * 菜单权限业务对象 sys_menu
 */
export interface SysMenuBo {
  /**
   * 激活菜单路径
   * @minLength 0
   * @maxLength 255
   */
  activeMenu?: string;
  /**
   * 组件路径
   * @minLength 0
   * @maxLength 200
   */
  component?: string;
  /**
   * 扩展字段
   * @minLength 0
   * @maxLength 2000
   */
  ext?: string;
  /** 菜单图标 */
  icon?: string;
  /** 是否缓存（Y缓存 N不缓存） */
  isCache?: string;
  /** 是否为外链（Y是 N否） */
  isFrame?: string;
  /** 菜单ID */
  menuId?: number;
  /**
   * 菜单名称
   * @minLength 0
   * @maxLength 50
   */
  menuName: string;
  /**
   * 菜单类型（M目录 C菜单 F按钮）
   * @minLength 1
   */
  menuType: string;
  /** 显示顺序 */
  orderNum: number;
  /** 父菜单ID */
  parentId?: number;
  /**
   * 路由地址
   * @minLength 0
   * @maxLength 200
   */
  path?: string;
  /**
   * 权限标识
   * @minLength 0
   * @maxLength 100
   * @pattern ^$|^[a-zA-Z0-9_]+:[a-zA-Z0-9_*]+:[a-zA-Z0-9_*]+$
   */
  perms?: string;
  /** 路由参数 */
  queryParam?: string;
  /** 备注 */
  remark?: string;
  /** 菜单状态（0正常 1停用） */
  status?: string;
  /** 显示状态（0显示 1隐藏） */
  visible?: string;
}

/**
 * 通知公告业务对象 sys_notice
 */
export interface SysNoticeBo {
  /** 创建人名称 */
  createByName?: string;
  /** 公告内容 */
  noticeContent?: string;
  /** 公告ID */
  noticeId?: number;
  /**
   * 公告标题
   * @minLength 0
   * @maxLength 50
   */
  noticeTitle: string;
  /** 公告类型（1通知 2公告） */
  noticeType?: string;
  /** 备注 */
  remark?: string;
  /** 公告状态（0正常 1关闭） */
  status?: string;
}

/**
 * 请求参数
 */
export type SysOperLogBoParams = { [key: string]: unknown };

/**
 * 操作日志记录业务对象 sys_oper_log
 */
export interface SysOperLogBo {
  /** 浏览器类型 */
  browser?: string;
  /** 业务类型（0其它 1新增 2修改 3删除） */
  businessType?: number;
  /** 业务类型数组 */
  businessTypes?: number[];
  /** 客户端 */
  clientKey?: string;
  /** 消耗时间 */
  costTime?: number;
  /** 操作部门ID */
  deptId?: number;
  /** 部门名称 */
  deptName?: string;
  /** 设备类型 */
  deviceType?: string;
  /** 错误消息 */
  errorMsg?: string;
  /** 返回参数 */
  jsonResult?: string;
  /** 方法名称 */
  method?: string;
  /** 日志主键 */
  operId?: number;
  /** 主机地址 */
  operIp?: string;
  /** 操作地点 */
  operLocation?: string;
  /** 操作人员 */
  operName?: string;
  /** 请求参数 */
  operParam?: string;
  /** 操作时间 */
  operTime?: string;
  /** 请求URL */
  operUrl?: string;
  /** 操作类别（0其它 1后台用户 2手机端用户） */
  operatorType?: number;
  /** 操作系统 */
  os?: string;
  /** 请求参数 */
  params?: SysOperLogBoParams;
  /** 请求方式 */
  requestMethod?: string;
  /** 操作状态（0正常 1异常） */
  status?: number;
  /** 模块标题 */
  title?: string;
  /** 操作用户ID */
  userId?: number;
}

/**
 * 请求参数
 */
export type SysOssBoParams = { [key: string]: unknown };

/**
 * OSS对象存储分页查询对象 sys_oss
 */
export interface SysOssBo {
  /** 创建者 */
  createBy?: number;
  /** 扩展字段 */
  ext1?: string;
  /** 文件名 */
  fileName?: string;
  /** 文件后缀名 */
  fileSuffix?: string;
  /** 原名 */
  originalName?: string;
  /** ossId */
  ossId?: number;
  /** 请求参数 */
  params?: SysOssBoParams;
  /** 服务商 */
  service?: string;
  /** URL地址 */
  url?: string;
}

/**
 * 对象存储配置业务对象 sys_oss_config
 */
export interface SysOssConfigBo {
  /**
   * accessKey
   * @minLength 2
   * @maxLength 100
   */
  accessKey: string;
  /**
   * 桶权限类型(0private 1public 2custom)
   * @minLength 1
   */
  accessPolicy: string;
  /**
   * 桶名称
   * @minLength 2
   * @maxLength 100
   */
  bucketName: string;
  /**
   * 配置key
   * @minLength 2
   * @maxLength 100
   */
  configKey: string;
  /** 自定义域名 */
  domainUrl?: string;
  /**
   * 访问站点
   * @minLength 2
   * @maxLength 100
   */
  endpoint: string;
  /** 扩展字段 */
  ext1?: string;
  /** 是否https（Y=是,N=否） */
  isHttps?: string;
  /** 主键 */
  ossConfigId: number;
  /** 前缀 */
  prefix?: string;
  /** 域 */
  region?: string;
  /** 备注 */
  remark?: string;
  /**
   * 秘钥
   * @minLength 2
   * @maxLength 100
   */
  secretKey: string;
  /** 是否默认（Y=是,N=否） */
  status?: string;
}

/**
 * 请求参数
 */
export type SysPostBoParams = { [key: string]: unknown };

/**
 * 岗位信息业务对象 sys_post
 */
export interface SysPostBo {
  /** 归属部门id（部门树） */
  belongDeptId?: number;
  /** 部门id（单部门） */
  deptId: number;
  /** 请求参数 */
  params?: SysPostBoParams;
  /**
   * 岗位类别编码
   * @minLength 0
   * @maxLength 100
   */
  postCategory?: string;
  /**
   * 岗位编码
   * @minLength 0
   * @maxLength 64
   */
  postCode: string;
  /** 岗位ID */
  postId?: number;
  /**
   * 岗位名称
   * @minLength 0
   * @maxLength 50
   */
  postName: string;
  /** 显示顺序 */
  postSort: number;
  /** 备注 */
  remark?: string;
  /** 状态（0正常 1停用） */
  status?: string;
}

/**
 * 请求参数
 */
export type SysRoleBoParams = { [key: string]: unknown };

/**
 * 角色信息业务对象 sys_role
 */
export interface SysRoleBo {
  /** 数据范围（1：全部数据权限 2：自定数据权限 3：本部门数据权限 4：本部门及以下数据权限 5：仅本人数据权限 6：部门及以下或本人数据权限） */
  dataScope?: string;
  /** 部门树选择项是否关联显示 */
  deptCheckStrictly?: boolean;
  /** 部门组（数据权限） */
  deptIds?: number[];
  /** 菜单树选择项是否关联显示 */
  menuCheckStrictly?: boolean;
  /** 菜单组 */
  menuIds?: number[];
  /** 请求参数 */
  params?: SysRoleBoParams;
  /** 备注 */
  remark?: string;
  /** 角色ID */
  roleId?: number;
  /**
   * 角色权限字符串
   * @minLength 0
   * @maxLength 100
   */
  roleKey: string;
  /**
   * 角色名称
   * @minLength 0
   * @maxLength 30
   */
  roleName: string;
  /** 显示顺序 */
  roleSort: number;
  /** 角色状态（0正常 1停用） */
  status?: string;
  /** 判断当前角色是否为超级管理员角色。 */
  superAdmin?: boolean;
}

/**
 * 请求参数
 */
export type SysUserBoParams = { [key: string]: unknown };

/**
 * 用户信息业务对象 sys_user
 */
export interface SysUserBo {
  /** 头像 OSS ID */
  avatar?: number;
  /** 创建者 */
  createBy?: number;
  /** 部门ID */
  deptId?: number;
  /**
   * 用户邮箱
   * @minLength 0
   * @maxLength 50
   */
  email?: string;
  /** 排除不查询的用户(工作流用) */
  excludeUserIds?: string;
  /** 用户性别（0男 1女 2未知） */
  gender?: string;
  /**
   * 用户昵称
   * @minLength 0
   * @maxLength 30
   */
  nickName: string;
  /** 请求参数 */
  params?: SysUserBoParams;
  /** 密码 */
  password?: string;
  /** 手机号码 */
  phoneNumber?: string;
  /** 岗位组 */
  postIds?: number[];
  /** 备注 */
  remark?: string;
  /** 数据权限 当前角色ID */
  roleId?: number;
  /**
   * 角色组
   * @minItems 1
   * @maxItems 2147483647
   */
  roleIds?: number[];
  /** 账号状态（0正常 1停用） */
  status?: string;
  /** 判断当前用户是否为超级管理员。 */
  superAdmin?: boolean;
  /** 更新者 */
  updateBy?: number;
  /** 用户ID */
  userId?: number;
  /** 用户ID */
  userIds?: string;
  /**
   * 用户账号
   * @minLength 2
   * @maxLength 30
   */
  userName: string;
  /** 用户类型（sys_user系统用户） */
  userType?: string;
}

/**
 * 用户密码修改
 */
export interface SysUserPasswordBo {
  /**
   * 新密码
   * @minLength 1
   */
  newPassword: string;
  /**
   * 旧密码
   * @minLength 1
   */
  oldPassword: string;
}

/**
 * 个人信息业务处理
 */
export interface SysUserProfileBo {
  /** 头像 OSS ID */
  avatar?: number;
  /**
   * 用户邮箱
   * @minLength 0
   * @maxLength 50
   */
  email?: string;
  /** 用户性别（0男 1女 2未知） */
  gender?: string;
  /**
   * 用户昵称
   * @minLength 0
   * @maxLength 30
   */
  nickName?: string;
  /**
   * 手机号码
   * @pattern (?:0|86|\+86)?1[3-9]\d{9}
   */
  phoneNumber?: string;
}

/**
 * 用户和角色关联 sys_user_role
 */
export interface SysUserRole {
  /** 角色ID */
  roleId?: number;
  /** 用户ID */
  userId?: number;
}

/**
 * 任务操作业务对象，用于描述任务委派、转办、加签等操作的必要参数
 *  包含了用户ID、任务ID、任务相关的消息、以及加签/减签的用户ID
 */
export interface TaskOperationBo {
  /** 意见或备注信息（可选） */
  message?: string;
  /** 消息类型 */
  messageType?: string[];
  /** 任务ID（必填） */
  taskId: number;
  /** 委派/转办人的用户ID（必填，准对委派/转办人操作） */
  userId?: string;
  /** 加签/减签人的用户ID列表（必填，针对加签/减签操作） */
  userIds?: string[];
}

/**
 * 测试单表业务对象 test_demo
 */
export interface TestDemoBo {
  /** 部门id */
  deptId: number;
  /** 主键 */
  id: number;
  /** 排序号 */
  orderNum: number;
  /**
   * key键
   * @minLength 1
   */
  testKey: string;
  /** 用户id */
  userId: number;
  /**
   * 值
   * @minLength 1
   */
  value: string;
  /** 版本 */
  version?: number;
}

/**
 * 请求参数
 */
export type TestLeaveBoParams = { [key: string]: unknown };

/**
 * 请假业务对象 test_leave
 */
export interface TestLeaveBo {
  /** 申请编号 */
  applyCode?: string;
  /** 结束时间 */
  endDate: string;
  /** 结束时间 */
  endLeaveDays?: number;
  /** 流程code */
  flowCode?: string;
  /** 主键 */
  id: number;
  /** 请假天数 */
  leaveDays?: number;
  /**
   * 请假类型
   * @minLength 1
   */
  leaveType: string;
  /** 请求参数 */
  params?: TestLeaveBoParams;
  /** 请假原因 */
  remark?: string;
  /** 开始时间 */
  startDate: string;
  /** 开始时间 */
  startLeaveDays?: number;
  /** 状态 */
  status?: string;
}

/**
 * 测试树表业务对象 test_tree
 */
export interface TestTreeBo {
  /** 部门id */
  deptId: number;
  /** 主键 */
  id: number;
  /** 父ID */
  parentId?: number;
  /**
   * 树节点名
   * @minLength 1
   */
  treeName: string;
  /** 用户id */
  userId: number;
}

// Generated by nds-api. Do not edit manually.
/**
 * 获取图片验证码。<br><h3>访问权限</h3><br>> **权限策略**：忽略权限检查<br>
 * @summary 获取图片验证码。
 */
export const createop603c509fd6c0a03c = (instance?: NdsAPI) =>
  bindOperation<[], HttpResult<RCaptchaVo, RCaptchaVo, 200>, Record<401, string>>(
    {
      meta: {
        sourceId: 'ruoyi',
        group: 'default',
        operation: 'getCaptcha',
        operationId: 'getCode',
        method: 'GET',
        path: '/auth/code',
        summary: '获取图片验证码。'
      },
      origin: 'ruoyi',
      method: 'GET',
      path: '/auth/code',
      arity: 0,
      statuses: [200],
      errorStatuses: [401],
      responses: { '200': [{ mediaType: '*/*', kind: 'json' }], '401': [{ mediaType: '*/*', kind: 'json' }] },
      authPolicy: 'none'
    },
    instance,
    args => prepareRequest('/auth/code', [], undefined)
  );
export const getCode = /*#__PURE__*/ createop603c509fd6c0a03c();

/**
 * 获取用户信息
 * @summary 获取用户信息
 */
export const createop3728b9884de1e924 = (instance?: NdsAPI) =>
  bindOperation<[], HttpResult<RUserInfoVo, RUserInfoVo, 200>, Record<401, string>>(
    {
      meta: {
        sourceId: 'ruoyi',
        group: 'default',
        operation: 'getCurrentUser',
        operationId: 'getInfo_6',
        method: 'GET',
        path: '/system/user/getInfo',
        summary: '获取用户信息'
      },
      origin: 'ruoyi',
      method: 'GET',
      path: '/system/user/getInfo',
      arity: 0,
      statuses: [200],
      errorStatuses: [401],
      responses: { '200': [{ mediaType: '*/*', kind: 'json' }], '401': [{ mediaType: '*/*', kind: 'json' }] }
    },
    instance,
    args => prepareRequest('/system/user/getInfo', [], undefined)
  );
export const getInfo6 = /*#__PURE__*/ createop3728b9884de1e924();
