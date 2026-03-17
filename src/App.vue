<template>
  <div class="layout-container">
    <el-container style="height: 100vh;">
      <!-- 顶部：增加项目Slogan -->
      <el-header class="custom-header">
        <div class="logo-area">
          <el-icon><Monitor /></el-icon>
          <h2 style="margin-left: 10px;">深眸原绿 —— 高原矿区生态修复评估系统(演示)</h2>
        </div>
        <div class="status-tags">
          <el-tag type="info" class="mx-1" effect="plain">卫星：高分二号</el-tag>
          <el-tag type="warning" class="mx-1" effect="plain">无人机：DJI-M300</el-tag>
          <el-tag type="primary" class="mx-1" effect="plain">传感器：在线</el-tag>
        </div>
      </el-header>

      <el-container>
        <!-- 侧边栏 -->
        <el-aside width="200px" style="background-color: #f5f7fa; border-right: 1px solid #ddd;">
          <el-menu :default-active="activeMenu" @select="handleMenuSelect">
            <el-menu-item index="monitoring">
              <el-icon><DataLine /></el-icon> 矿区实时监测
            </el-menu-item>
            <el-menu-item index="fusion">
              <el-icon><Connection /></el-icon> 多源数据融合
            </el-menu-item>
            <el-menu-item index="analysis">
              <el-icon><PieChart /></el-icon> 修复效果评估
            </el-menu-item>
          </el-menu>
        </el-aside>

        <el-main>
          <!-- 模块一：实时监测 -->
          <div v-if="activeMenu === 'monitoring'">
            <el-row :gutter="20">
              <el-col :span="8" v-for="item in cards" :key="item.title">
                <el-card shadow="hover" class="data-card">
                  <div class="card-tag">{{ item.source }}</div>
                  <div class="card-label">{{ item.title }}</div>
                  <div class="card-value">{{ item.value }} <small>{{ item.unit }}</small></div>
                </el-card>
              </el-col>
            </el-row>
            <el-row :gutter="20" style="margin-top: 20px;">
              <el-col :span="12">
                <el-card header="植被演变趋势图 (卫星+无人机融合分析)">
                  <div id="trend-chart" style="height: 380px;"></div>
                </el-card>
              </el-col>
              <el-col :span="12">
                <el-card header="天空地融合地图可视化">
                  <div id="map-container" style="height: 380px; border-radius: 8px;"></div>
                </el-card>
              </el-col>
            </el-row>
          </div>

          <!-- 模块二：多源数据融合管理 (左侧地图部分) -->
          <div v-if="activeMenu === 'fusion'">
            <el-row :gutter="20">
              <el-col :span="16">
                <el-card header="数据融合时空对齐预览">
                  <!-- 重点：这里换成了一个 ID 为 fusion-map-container 的地图层 -->
                  <div id="fusion-map-container" style="height: 500px; border-radius: 8px;"></div>
                </el-card>
              </el-col>

              <!-- 右侧内容完全保持不动 -->
              <el-col :span="8">
                <el-card header="多源数据流状态">
                  <el-descriptions column="1" border>
                    <el-descriptions-item label="【天】卫星影像">高分系列 (1.2m分辨率)</el-descriptions-item>
                    <el-descriptions-item label="【空】无人机链路">高清航拍 (5cm分辨率)</el-descriptions-item>
                    <el-descriptions-item label="【地】IoT传感器">5G 实时回传</el-descriptions-item>
                    <el-descriptions-item label="数据对齐误差"> < 0.23m </el-descriptions-item>
                    <el-descriptions-item label="融合算法模型">ResNet-50 + SVM</el-descriptions-item>
                  </el-descriptions>
                  <div style="margin-top: 20px; text-align: center;">
                    <el-button type="success" @click="handleMenuSelect('monitoring')">进入可视化大屏</el-button>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>

          <!-- 模块三：评估分析 -->
          <div v-if="activeMenu === 'analysis'">
            <el-row :gutter="20">
              <el-col :span="12">
                <el-card header="生态修复综合指数 (融合评估)">
                  <div id="gauge-chart" style="height: 400px;"></div>
                </el-card>
              </el-col>
              <el-col :span="12">
                <el-card header="评估维度细分">
                  <el-rate v-model="evaluationScores.soil" disabled show-score text-color="#ff9900" score-template="土壤稳定性: {value}分"></el-rate>
                  <el-rate v-model="evaluationScores.veg" disabled show-score text-color="#2e7d32" score-template="植被覆盖度: {value}分" style="margin-top:20px"></el-rate>
                  <el-divider />
                  <p><b>结论建议：</b> 矿区东南角复绿效果显著，建议加大地面灌溉频率。</p>
                </el-card>
              </el-col>
            </el-row>
          </div>
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { Monitor, DataLine, Connection, PieChart } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import L from 'leaflet'

const activeMenu = ref('monitoring')
const evaluationScores = { soil: 4.5, veg: 4.8 }

const cards = ref([
  { title: '平均植被覆盖', value: '45.12', unit: '%', source: '卫星+无人机融合' },
  { title: '土壤中位水分', value: '12.8', unit: '%', source: '地面传感器' },
  { title: '环境实时气压', value: '645', unit: 'hPa', source: '地面监测站' }
])

let trendChart, gaugeChart, map,fusionMap;
const historyData = ref([45, 45.2, 44.9, 45.5, 45.3])

const handleMenuSelect = (index) => {
  activeMenu.value = index
  nextTick(() => {
    if (index === 'monitoring') {
      initMap();
      initTrendChart();
    } else if (index === 'analysis') {
      initGaugeChart();
    } else if (index === 'fusion') {
      // 增加这一行：切换到融合页时加载地图
      initFusionMap();
    }
  })
}

// 优化后的地图：体现天空地融合
const initMap = () => {
  if (map) map.remove();
  map = L.map('map-container').setView([36.5, 101.7], 13);

  // 1. 【天】卫星层
  const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}').addTo(map);

  // 2. 【空】无人机层 (模拟一个高清范围)
  const droneRange = L.rectangle([[36.51, 101.71], [36.49, 101.69]], { color: "#ff7800", weight: 2, fillOpacity: 0.1 });

  // 3. 【地】传感器层 (模拟两个标注)
  const sensorA = L.marker([36.505, 101.705]).bindPopup("地面传感器 A-1");
  const sensorB = L.marker([36.495, 101.695]).bindPopup("地面传感器 B-2");
  const groundGroup = L.layerGroup([sensorA, sensorB]);

  // 4. 【融】融合评估层 (热力圆)
  const fusionArea = L.circle([36.5, 101.7], { radius: 1500, color: 'lime', fillOpacity: 0.2 }).bindPopup("多源融合高修复区");

  // 5. 图层控制 (这是“融合”的核心体现)
  const baseMaps = { "卫星底图(天)": satellite };
  const overlayMaps = {
    "无人机巡检区(空)": droneRange,
    "地面传感器点(地)": groundGroup,
    "数据融合分析结果": fusionArea
  };
  L.control.layers(baseMaps, overlayMaps, { collapsed: false }).addTo(map);

  // 默认开启所有图层展示融合
  droneRange.addTo(map);
  groundGroup.addTo(map);
  fusionArea.addTo(map);
};

const initFusionMap = () => {
  // 防止重复创建
  if (fusionMap) fusionMap.remove();

  // 创建融合页面的预览地图
  fusionMap = L.map('fusion-map-container').setView([36.5, 101.7], 12);

  // 加载一个标准地图（区别于主页的卫星图，体现数据对齐参考系）
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(fusionMap);

  // 在地图上画一个代表“对齐区域”的虚线框
  L.rectangle([[36.52, 101.72], [36.48, 101.68]], {
    color: "#2e7d32",
    weight: 2,
    dashArray: '5, 10',
    fillOpacity: 0.1
  }).addTo(fusionMap).bindTooltip("多源数据时空对齐中心区", { permanent: true });
};

const initTrendChart = () => {
  const dom = document.getElementById('trend-chart');
  if (!dom) return;
  trendChart = echarts.init(dom);
  trendChart.setOption({
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: ['1', '2', '3', '4', '5'] },
    yAxis: { type: 'value', min: 40 },
    series: [{ data: historyData.value, type: 'line', smooth: true, color: '#2e7d32', areaStyle: {opacity: 0.1} }]
  });
}

const initGaugeChart = () => {
  const dom = document.getElementById('gauge-chart');
  if (!dom) return;
  gaugeChart = echarts.init(dom);
  gaugeChart.setOption({
    series: [{ type: 'gauge', progress: { show: true }, detail: { formatter: '{value}' }, data: [{ value: 92, name: '修复评分' }] }]
  });
}

onMounted(() => {
  handleMenuSelect('monitoring');
  setInterval(() => {
    if (activeMenu.value === 'monitoring') {
      const newVal = parseFloat((Math.random() * 2 + 44).toFixed(2));
      cards.value[0].value = newVal;
      historyData.value.push(newVal);
      if (historyData.value.length > 10) historyData.value.shift();
      if (trendChart) {
        trendChart.setOption({ xAxis: { data: historyData.value.map((_, i) => i + 1) }, series: [{ data: historyData.value }] });
      }
    }
  }, 3000);
})
</script>

<style scoped>
.custom-header { background-color: #1b5e20; color: white; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; }
.logo-area { display: flex; align-items: center; }
.data-card { position: relative; overflow: hidden; }
.card-tag { position: absolute; top: 0; right: 0; background: #e8f5e9; color: #2e7d32; padding: 2px 8px; font-size: 10px; border-radius: 0 0 0 8px; }
.card-label { color: #666; font-size: 14px; margin-top: 10px; }
.card-value { font-size: 28px; font-weight: bold; color: #2e7d32; margin: 10px 0; }
</style>