/* LifeTop - weather module (external API fetching disabled in LTS Access) */

export function weatherNumber(value, unit = '') {
    return typeof value === 'number' && Number.isFinite(value) ? `${Math.round(value)}${unit}` : '--';
}

export function forecastIndex(times, currentTime) {
    const index = times.findIndex(time => time >= currentTime);
    return index < 0 ? Math.max(0, times.length - 1) : index;
}

export async function fetchWeather() {
    // 外部天気API・位置情報取得は停止しています
}

export async function getWeatherData() {
    // 外部天気API取得は停止しています
}

export function showWeatherDetail() {
    // 天気ウィジェット・詳細表示は停止しています
}

export function closeWeatherDetail() {
    const modal = document.getElementById('weather-detail-modal');
    if (modal) {
        modal.classList.remove('active');
        modal.inert = true;
    }
}

export function parseWeatherCode(code) {
    const mapping = {
        0: { text: "快晴", icon: "wb_sunny" },
        1: { text: "晴れ", icon: "wb_sunny" },
        2: { text: "一部曇", icon: "filter_drama" },
        3: { text: "曇り", icon: "cloud" },
        45: { text: "霧", icon: "foggy" },
        48: { text: "霧", icon: "foggy" },
        51: { text: "弱い霧雨", icon: "rainy" },
        53: { text: "霧雨", icon: "rainy" },
        55: { text: "強い霧雨", icon: "rainy" },
        61: { text: "小雨", icon: "rainy" },
        63: { text: "雨", icon: "rainy" },
        65: { text: "大雨", icon: "rainy" },
        71: { text: "小雪", icon: "ac_unit" },
        73: { text: "雪", icon: "ac_unit" },
        75: { text: "大雪", icon: "ac_unit" },
        77: { text: "細かい雪", icon: "ac_unit" },
        80: { text: "にわか雨", icon: "rainy_light" },
        81: { text: "にわか雨", icon: "rainy" },
        82: { text: "激しいにわか雨", icon: "rainy" },
        85: { text: "にわか雪", icon: "ac_unit" },
        86: { text: "激しいにわか雪", icon: "ac_unit" },
        95: { text: "雷雨", icon: "thunderstorm" },
        96: { text: "ひょうを伴う雷雨", icon: "thunderstorm" },
        99: { text: "激しい雷雨", icon: "thunderstorm" }
    };
    return mapping[code] || { text: "不明", icon: "filter_drama" };
}
