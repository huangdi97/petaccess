// Public directories identify leads only. Never feed them to the rule engine.
export const leads = [
  {
    id: "sz-lead-1",
    name: "至正潮菜",
    site: "华侨城",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-2",
    name: "AVANT",
    site: "华侨城",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-3",
    name: "吴·现代潮菜",
    site: "华侨城",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-4",
    name: "La Tablée",
    site: "华侨城",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-5",
    name: "Stone Sal 言盐",
    site: "粤海金地威新",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-6",
    name: "粤海荟",
    site: "深圳湾睿印",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-7",
    name: "齐武",
    site: "海岸城",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-8",
    name: "晴空",
    site: "深圳湾万象城",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-9",
    name: "水岸十里",
    site: "万象前海",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-10",
    name: "云璟",
    site: "鹏瑞莱佛士酒店",
    url: "https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html",
  },
  {
    id: "sz-lead-11",
    name: "蔡澜港式点心",
    site: "海岸城",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-12",
    name: "小南记",
    site: "南头",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-13",
    name: "譽八仙",
    site: "万象天地",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-14",
    name: "徐记海鲜 MASTER",
    site: "侨城一号",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-15",
    name: "粤海荟",
    site: "科技园",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-16",
    name: "蘩楼",
    site: "华强北",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-17",
    name: "蚝门九式",
    site: "莲花",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-18",
    name: "匠传点心",
    site: "上梅林",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-19",
    name: "陶陶居·庭院",
    site: "宝安壹方城",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
  {
    id: "sz-lead-20",
    name: "圣丰城酒家·喜宴",
    site: "宝安大仟里",
    url: "https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html",
  },
];
export interface MapProvider {
  search(city: string, place: string): string;
}
export const amap: MapProvider = {
  search(city, place) {
    return (
      "https://uri.amap.com/search?view=map&src=PetAccess&city=" +
      encodeURIComponent(city) +
      "&keyword=" +
      encodeURIComponent(place)
    );
  },
};
