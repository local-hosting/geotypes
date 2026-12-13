/**
 * Inland cities a stumble starts from, so the map has roads and labels to show.
 * Each center sits in a cell `isLand` accepts; coastal cities fall outside the 1° land grid.
 */
export const STUMBLE_PLACES: readonly (readonly [name: string, lng: number, lat: number])[] = [
  ['Paris', 2.35, 48.86], ['Madrid', -3.7, 40.42], ['Berlin', 13.4, 52.52], ['Moscow', 37.62, 55.76],
  ['Warsaw', 21.01, 52.23], ['Prague', 14.42, 50.08], ['Vienna', 16.37, 48.21], ['Budapest', 19.04, 47.5],
  ['Munich', 11.58, 48.14], ['Milan', 9.19, 45.46], ['Lyon', 4.84, 45.76], ['Frankfurt', 8.68, 50.11],
  ['Zurich', 8.54, 47.38], ['Brussels', 4.35, 50.85], ['Kyiv', 30.52, 50.45], ['Minsk', 27.56, 53.9],
  ['Bucharest', 26.1, 44.43], ['Sofia', 23.32, 42.7], ['Belgrade', 20.46, 44.79], ['Ankara', 32.86, 39.93],
  ['Tehran', 51.39, 35.69], ['Baghdad', 44.37, 33.31], ['Riyadh', 46.68, 24.71], ['Kabul', 69.21, 34.56],
  ['Tashkent', 69.24, 41.3], ['Almaty', 76.89, 43.24], ['Delhi', 77.21, 28.61], ['Lahore', 74.35, 31.55],
  ['Bangalore', 77.59, 12.97], ['Hyderabad', 78.49, 17.39], ['Kathmandu', 85.32, 27.72], ['Kunming', 102.83, 24.88],
  ['Chengdu', 104.07, 30.57], ['Xian', 108.94, 34.34], ['Beijing', 116.4, 39.9], ['Wuhan', 114.31, 30.59],
  ['Ulaanbaatar', 106.92, 47.89], ['Hanoi', 105.85, 21.03], ['Chiang Mai', 98.99, 18.79], ['Johannesburg', 28.05, -26.2],
  ['Nairobi', 36.82, -1.29], ['Addis Ababa', 38.76, 9.03], ['Kampala', 32.58, 0.35], ['Kinshasa', 15.27, -4.44],
  ['Lusaka', 28.32, -15.39], ['Harare', 31.05, -17.83], ['Kano', 8.52, 12], ['Bamako', -8, 12.64],
  ['Khartoum', 32.56, 15.5], ['Marrakesh', -7.99, 31.63], ['Mexico City', -99.13, 19.43], ['Guadalajara', -103.35, 20.66],
  ['Denver', -104.99, 39.74], ['Dallas', -96.8, 32.78], ['Kansas City', -94.58, 39.1], ['Atlanta', -84.39, 33.75],
  ['Nashville', -86.78, 36.16], ['Phoenix', -112.07, 33.45], ['Las Vegas', -115.14, 36.17], ['Calgary', -114.07, 51.05],
  ['Winnipeg', -97.14, 49.9], ['Indianapolis', -86.16, 39.77], ['Minneapolis', -93.27, 44.98], ['Salt Lake City', -111.89, 40.76],
  ['Bogota', -74.07, 4.71], ['Quito', -78.47, -0.18], ['La Paz', -68.15, -16.5], ['Brasilia', -47.88, -15.79],
  ['Belo Horizonte', -43.94, -19.92], ['Cordoba', -64.18, -31.42], ['Santiago', -70.67, -33.45], ['Asuncion', -57.58, -25.26],
  ['Mendoza', -68.84, -32.89], ['Canberra', 149.13, -35.28], ['Alice Springs', 133.88, -23.7], ['Krasnoyarsk', 92.87, 56.01],
  ['Novosibirsk', 82.92, 55.03], ['Yekaterinburg', 60.6, 56.84], ['Kazan', 49.11, 55.79], ['Toulouse', 1.44, 43.6],
  ['Seville', -5.98, 37.39], ['Florence', 11.26, 43.77], ['Krakow', 19.94, 50.06], ['Dresden', 13.74, 51.05],
  ['Strasbourg', 7.75, 48.57], ['Lviv', 24.03, 49.84], ['Amman', 35.93, 31.95], ['Isfahan', 51.67, 32.65],
  ['Jaipur', 75.79, 26.91], ['Lucknow', 80.95, 26.85], ['Zhengzhou', 113.63, 34.75], ['Taiyuan', 112.55, 37.87],
  ['Lanzhou', 103.83, 36.06], ['Mandalay', 96.08, 21.96], ['Lilongwe', 33.79, -13.96], ['Windhoek', 17.08, -22.56],
  ['Gaborone', 25.91, -24.65], ['Ouagadougou', -1.52, 12.37], ['Niamey', 2.11, 13.51], ['Oklahoma City', -97.52, 35.47],
  ['Chihuahua', -106.07, 28.63], ['Edmonton', -113.49, 53.55], ['Boise', -116.2, 43.62], ['Albuquerque', -106.65, 35.08],
  ['Saskatoon', -106.67, 52.13], ['Medellin', -75.56, 6.24], ['Goiania', -49.25, -16.69], ['Campinas', -47.06, -22.91],
  ['Tucuman', -65.22, -26.81],
];
