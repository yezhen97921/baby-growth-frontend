/* antd 主题桥接：把「净白·商店」调色板映射为 antd v6 的 ThemeConfig。
   主色/圆角/字体对齐自研设计；亮暗交给 antd 的 default/dark algorithm，
   surface/text/border 同步到自研色板，使 antd 控件与特有版式无缝融合。 */
import { theme as antdTheme, type ThemeConfig } from 'antd'
import { PRESET } from './theme'

export function buildAntdTheme(dark: boolean): ThemeConfig {
  const s = dark ? PRESET.dark : PRESET.light
  return {
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: PRESET.primary,
      colorInfo: PRESET.primary,
      colorLink: PRESET.primary,
      colorWarning: PRESET.accent, // 橙色高亮对齐到 warning 语义
      borderRadius: 12, // 对齐 --radius-sm
      borderRadiusLG: 16,
      fontFamily: PRESET.fontUi,
      colorText: s.ink,
      colorTextSecondary: s.inkSoft,
      colorTextTertiary: s.inkFaint,
      colorBgBase: s.bg,
      colorBgContainer: s.surface,
      colorBgElevated: s.surface,
      colorBgLayout: s.bg,
      colorBorder: s.lineStrong,
      colorBorderSecondary: s.line,
    },
    components: {
      // 选中高亮统一用「高亮橙」：Segmented 选中药丸 = accent 橙 + 白字
      // （CheckableTag 选中态无对应 token，见 app.css 的 .ant-tag-checkable-checked）。
      Segmented: {
        itemSelectedBg: PRESET.accent,
        itemSelectedColor: '#ffffff',
      },
    },
  }
}
