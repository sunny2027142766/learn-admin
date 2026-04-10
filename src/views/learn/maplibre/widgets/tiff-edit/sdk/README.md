# TIFF Edit SDK 技术实现说明

## 1. 文档目标

本文档面向后续开发、维护和排障人员，重点说明 `tiff-edit/sdk` 当前的技术架构、关键数据流、地理参考处理方式、精细化编辑策略、风险点以及建议的维护方式。

如果只想了解产品如何使用，请看上级目录下的 `README.md`。  
如果要做客户演示或汇报，请看 `../INTRODUCE.md`。

## 2. SDK 的职责边界

当前 SDK 不是一个“完整 GIS 引擎”，而是一个围绕 GeoTIFF 在线编辑场景组织起来的轻量编辑内核。它只处理以下几件事：

- 读取 TIFF / GeoTIFF 数据
- 将 TIFF 解析为内存中的可编辑数据集
- 根据当前波段和色带配置进行可视化渲染
- 提供像元检查、笔刷修改、曲面命中与预览
- 管理撤销 / 重做历史
- 导出修改后的 TIFF

它不负责：

- 创建地图实例
- 处理复杂投影转换管线
- 做大型栅格计算或服务端分块
- 做完整遥感影像分析能力

SDK 被上层 `useTiffEditWidget.ts` 调用，并由 `index.vue` 负责呈现面板 UI。

## 3. 目录结构

当前 `sdk` 目录下的主要文件职责如下：

- `types.ts`
  - 所有核心数据结构和接口类型定义
- `tiff.ts`
  - GeoTIFF 读取、元数据提取、地理参考构建、统计计算、导出
- `geo.ts`
  - 地图经纬度与像元坐标之间的换算
  - 像元边界和 polygon 生成
- `renderer.ts`
  - 地图上的栅格显示、像元格网显示、检查高亮、待提交预览
- `editor.ts`
  - SDK 主入口
  - 数据集状态、编辑逻辑、撤销重做、导出、渲染调用
- `color.ts`
  - 默认色带与颜色采样逻辑
- `index.ts`
  - 对外统一导出

## 4. 核心数据模型

### 4.1 `TiffRasterDataset`

这是整个 SDK 的核心对象，包含：

- 文件名
- 栅格宽高
- 波段数组
- 地理参考 `geo`
- 原始元数据快照 `metadata`
- `noDataValue`

它代表“当前正在内存中被编辑的 TIFF 数据”。

### 4.2 `RasterGeoReference`

`RasterGeoReference` 是当前精度问题最敏感的数据结构，包含：

- `bbox`
- `pixelWidth`
- `pixelHeight`
- `rasterType`
- `sourceCrsLabel`

这里要特别注意：

- `sourceCrsLabel` 只是 CRS 标签，不等于像元锚点一定正确。
- 真正影响像元边界和编辑命中的，是 `bbox + pixelWidth + pixelHeight + rasterType` 这一组。

### 4.3 `RasterMetadataSnapshot`

这个结构用于保留关键 GeoTIFF 元数据，便于：

- UI 面板展示
- 导出时复用
- 偏移问题排查

当前保留的重点字段包括：

- `ModelTiepoint`
- `ModelPixelScale`
- `ModelTransformation`
- `GeoKeyDirectory`
- `GT_RasterTypeGeoKey`
- `GeographicTypeGeoKey / ProjectedCSTypeGeoKey`
- `GDAL_NODATA`

### 4.4 `RasterPendingSelection`

这是精细化曲面编辑的核心中间态，包含：

- `pixels`
- `affectedCount`

它代表“已经根据曲面计算出来，但还没有真正写入 TIFF 的像元集合”。

这个中间态的存在，是当前产品逻辑中“预览后再提交”的技术基础。

## 5. 模块工作原理

## 5.1 `tiff.ts`

### 5.1.1 导入流程

`loadTiffDataset(file)` 的主要流程：

1. 读取文件为 `ArrayBuffer`
2. 使用 `geotiff` 的 `fromArrayBuffer` 打开 TIFF
3. 取第一幅 image
4. 获取宽高、波段数据、bounding box
5. 构造元数据快照
6. 基于元数据构造地理参考
7. 组装 `TiffRasterDataset`

### 5.1.2 地理参考构建

当前实现优先使用：

- `ModelPixelScale`
- `ModelTiepoint`
- `GT_RasterTypeGeoKey`

来推导 `bbox`，而不是完全信任 `image.getBoundingBox()`。

原因是：

- 仅依赖 `getBoundingBox()` 不足以统一导入、检查、格网显示和导出的像元锚点解释。
- 精细化编辑场景下，半像元偏移就会被放大。

当前关键逻辑：

- `GT_RasterTypeGeoKey = 1` 视为 `PixelIsArea`
- `GT_RasterTypeGeoKey = 2` 视为 `PixelIsPoint`
- 对 `point` 类型会在边界换算时引入 `0.5` 像元偏移

### 5.1.3 统计值计算

`calculateBandStats()` 会对当前波段计算：

- `min`
- `max`
- `mean`

并自动跳过：

- 非有限值
- `NoData`

这些统计值直接用于默认色带范围和面板展示。

### 5.1.4 导出逻辑

`exportTiffDataset(dataset)` 的核心流程：

1. 检查所有波段类型是否一致
2. 将多波段数据重新组织为 interleaved buffer
3. 构建安全导出 metadata
4. 调用 `writeArrayBuffer`
5. 生成 `Blob`

当前导出元数据构建有几个关键处理：

- 优先复用原始 `ModelPixelScale`
- 优先复用原始 `ModelTiepoint`
- `ModelTransformation` 不参与导出写回
- `undefined` 的 metadata 字段会被过滤掉

这样做是为了避开已知的：

- `failed to get value for key 34264`

这个错误本质上来自写出阶段对某些标签值的处理不兼容。

## 5.2 `geo.ts`

这个模块负责“地图经纬度”和“像元坐标”之间的互转，是精度问题的核心支撑模块。

当前主要能力包括：

- 经纬度转像元浮点坐标
- 经纬度转整型像元坐标
- 像元转中心点经纬度
- 像元转边界框
- 像元转 polygon
- 点是否位于 polygon 内判断

维护时要注意：

- 精细化编辑依赖的是统一的像元几何解释，不要在不同模块各自实现一套换算规则。
- 一旦修改像元边界逻辑，必须同步关注检查、高亮、曲面命中、导出四条链路是否仍然一致。

## 5.3 `renderer.ts`

`renderer.ts` 当前承担两类显示：

1. 栅格图显示
2. 像元格网显示

### 5.3.1 栅格图显示

当前仍然保留了 `canvas source + raster layer` 这一套显示链路，作用主要是：

- 导入后快速回显 TIFF
- 在小比例尺下做范围级浏览
- 作为格网模式无法承载时的降级显示

为了尽量降低视觉误导，当前 raster 图层开启了：

- `raster-resampling: "nearest"`

但要明确：

- 即便是 nearest，它仍然是显示链路的一部分，不等同于“真实单像元格网可视化”。

### 5.3.2 像元格网显示

当满足条件时，`renderer.ts` 会生成当前视野内的真实像元 polygon，并按波段值进行填色。

这是当前精细化编辑模式的关键能力，因为：

- 检查用的像元
- 绿色待提交预览像元
- 用户看到的主显示像元

三者使用的是同一套 cell geometry。

### 5.3.3 自动切换策略

当前存在一个可维护的折中策略：

- 如果当前视野内像元数量不大于 `10000`，则显示像元格网
- 如果数量过多，则隐藏格网并回退到 raster 图层

这样做是为了避免：

- 小比例尺下创建过量 polygon feature 导致严重性能问题

这也是为什么上层产品逻辑要求：

- 小比例尺只浏览
- 大比例尺才做精细编辑

### 5.3.4 叠加层

当前渲染控制器还维护了三个 overlay：

- 检查像元高亮
- 待提交像元预览
- 当前视野真实像元格网

具体表现为：

- 蓝色框：当前检查像元
- 绿色填充与边线：当前待提交像元集合

## 5.4 `editor.ts`

`TiffEditorSdk` 是实际的业务入口，负责把 `tiff.ts`、`geo.ts`、`renderer.ts` 串联起来。

### 5.4.1 当前职责

- 导入文件
- 保持当前数据集状态
- 管理当前波段和渲染配置
- 提供检查能力
- 提供笔刷和曲面编辑能力
- 管理撤销重做历史
- 导出当前数据

### 5.4.2 检查链路

检查流程是：

1. 鼠标经纬度进入 `inspect`
2. 通过 `coordinateToPixel` 命中像元
3. 读出当前波段的真实值
4. 把对应像元 polygon 交给 renderer 做蓝框高亮

所以检查结果以数据为准，不以视觉颜色为准。

### 5.4.3 笔刷修改

笔刷修改使用的是插值平滑写入方式：

- 以命中的像元为中心
- 按半径扩散
- 根据距离与强度计算权重
- 写入更新值
- 记录历史

它适合局部渐变式修补，不适合严格边界式修改。

### 5.4.4 曲面修改

曲面修改流程被拆成两段：

1. `previewPolygonSelection`
   - 将曲面坐标转换为像元坐标
   - 计算实际命中的像元集合
   - 保存到 `pendingSelection`
   - 渲染绿色预览
2. `commitPendingSelection`
   - 真正把待提交像元写入波段值
   - 记录历史
   - 清理预览

这套逻辑非常重要，因为它让“鼠标画出的轮廓”和“真正写入的像元集合”不再混为一谈。

### 5.4.5 历史机制

当前使用简单可靠的历史栈：

- `undoStack`
- `redoStack`

每次写入会记录：

- 波段索引
- 操作标签
- 每个被修改像元的 `before/after`

这是纯内存历史，不会持久化，也不会跨导入保留。

## 6. 上层交互如何接 SDK

当前上层接入方式分为两层：

- `useTiffEditWidget.ts`
  - 负责产品规则、交互编排、地图事件绑定、精细化缩放限制
- `index.vue`
  - 负责面板展示、按钮和表单控件

SDK 本身不关心 Element Plus，也不直接关心拖拽 UI。

## 7. 精细化编辑模式为什么这样设计

这部分是后续维护时最容易被“优化错”的地方。

### 7.1 为什么不能把所有层级都当成精确编辑层

因为小比例尺下：

- 可见像元太多
- 渲染性能会急剧下降
- 用户看到的视觉结果也不再适合做单像元精确判断

如果强行开放，会出现两个后果：

- 性能不可控
- 用户误把概览态当成精细编辑态

### 7.2 为什么必须先预览再提交

因为 TIFF 编辑最终落的是像元集合，不是几何曲线本身。

如果用户画完就立即改值，会失去一次最关键的确认机会：

- 当前实际命中的像元是否符合预期

在精细化数据修改场景里，这一步不能省。

## 8. 当前已知约束与注意事项

### 8.1 地理参考方面

- 当前实现面向 north-up 栅格
- 未对复杂旋转、斜切仿射进行完整支持
- 若 TIFF 只依赖 `ModelTransformation` 且包含复杂仿射，当前逻辑可能不够

### 8.2 显示一致性方面

- 小比例尺是概览态，不应拿来解释精确单像元值
- 精细化准确性应以像元格网模式为准

### 8.3 内存与性能方面

- 当前数据集是整幅载入内存
- 历史记录也是完整像元变更数组
- 大尺寸 TIFF、大范围多次修改会增加内存压力

### 8.4 导出方面

- 当前导出没有做压缩策略扩展
- 假定多波段类型一致
- 没有做分块导出或流式导出

### 8.5 精度认知方面

- `EPSG:4326` 正确，不代表显示层和像元层天然完全一致
- 真正决定像元锚点的，是 `ModelTiepoint + ModelPixelScale + GTRasterTypeGeoKey`

## 9. 后续开发建议

### 9.1 如果继续增强精度

优先顺序建议如下：

1. 补充对 `ModelTransformation` 的更完整支持
2. 增加更多元数据诊断面板
3. 为检查模式增加“当前像元边界坐标”展示
4. 为导出增加元数据一致性检查提示

### 9.2 如果继续增强产品体验

建议方向：

1. 增加最小编辑缩放的可配置能力
2. 增加“当前处于概览态 / 精细态”的更明显提示
3. 增加导出文件名自定义
4. 增加离散分类色带，便于分类栅格编辑

### 9.3 如果继续增强性能

建议方向：

1. 对格网 feature 做视窗级缓存
2. 将大数据集切换到瓦片化或分块渲染
3. 对历史记录做压缩或分段管理
4. 将大范围选区命中改造成更高效的数据结构

## 10. 维护时不要轻易改动的点

下面这些点如果要改，必须联动排查：

- `buildGeoReference`
- `coordinateToPixel / pixelToCoordinate / pixelToPolygon`
- `previewPolygonSelection`
- `renderer` 里的 cell grid 构造逻辑
- 导出时 `ModelTiepoint / ModelPixelScale / GTRasterTypeGeoKey` 的写法

因为这些地方共同决定：

- 地图上显示在哪里
- 检查框落在哪里
- 修改落在哪些像元
- 导出后数据还能否保持一致

## 11. 推荐维护流程

后续开发建议遵循下面的顺序：

1. 先确认修改属于产品层还是 SDK 层
2. 如果涉及像元几何或地理参考，优先从 `geo.ts` 和 `tiff.ts` 分析
3. 如果涉及“看起来不对”，同时检查显示层和数据层，不要只看颜色
4. 如果涉及导出异常，优先检查 metadata 传递链
5. 如果涉及性能问题，优先区分是格网 feature 过多，还是渲染链路过重

## 12. 总结

当前 SDK 的核心思想可以归纳为一句话：

- 让 TIFF 的显示、检查、预览、写入尽量围绕同一套像元几何展开，而不是围绕“看起来像什么”展开。

这也是它能够支撑“在线可视化 TIFF 精细编辑”的根本原因。
