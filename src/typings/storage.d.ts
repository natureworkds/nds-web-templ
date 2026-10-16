declare namespace StorageType {
  interface Session {
    themeColor: string;
  }
  interface Local {
    lang: App.I18n.LangType;
    mixSiderFixed: CommonType.YesOrNo;
    themeColor: string;
    darkMode: boolean;
    themeSettings: App.Theme.ThemeSetting;
    overrideThemeFlag: string;
    globalTabs: App.Global.Tab[];
    backupThemeSettingBeforeIsMobile: { layout: UnionKey.ThemeLayoutMode; siderCollapse: boolean };
  }
}
