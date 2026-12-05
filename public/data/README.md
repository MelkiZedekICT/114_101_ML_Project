# UCI Wall-Following Robot Navigation Dataset

Official files downloaded from the **UCI Machine Learning Repository** (Dataset ID 194):

- Source archive: `https://archive.ics.uci.edu/static/public/194/wall+following+robot+navigation+data.zip`
- Included files:
  - `sensor_readings_24.data` (`SHA-256: 901F0027C108917E47EE4E67BEDA95D6E81B598646C05383816DB6905915983D`)
  - `sensor_readings_4.data` (`SHA-256: 6E9728DEDEF8B35E31BA0BE11AEA85AA53BD248AB33652777DF81B95A4CC8C00`)
  - `sensor_readings_2.data` (`SHA-256: 3E2F8EC98AF5CC66D31B120222F92C0FBFD5033BBC78E50F8EDF74F2E236C9EE`)
  - `Wall-following.names` (original UCI dataset documentation)

## Verified Statistics (from the `.data` files)

- **Rows:** `5,456` per file (0 missing values, sampled at 9 Hz over 4 clockwise laps by SCITOS G5)
- **Classes:**
  - `Move-Forward`: `2,205` (`40.41%`)
  - `Sharp-Right-Turn`: `2,097` (`38.43%`)
  - `Slight-Right-Turn`: `826` (`15.14%`)
  - `Slight-Left-Turn`: `328` (`6.01%`)
- **Sensor range:** `0.340 m` to `5.087 m` in `sensor_readings_24.data`; `0.340 m` to `5.000 m` in `sensor_readings_4.data` and `sensor_readings_2.data`.
- **Sensor-angle & arc observation:** `Wall-following.names` text labels `US1 = 180° (front)` and `US13 = 0° (back)`, whereas numerical verification against `sensor_readings_4.data` and `sensor_readings_2.data` (`MAD = 0.000000000`) shows `US13 (0°)` is Front (`min(US11..15, 5.0)`), `US19 (+90°)` is Left (`min(US18..20, 5.0)`), `US7 (-90°)` is Right (`min(US5..9, 5.0)`), and `US1 (180°)` is Back (`min(US23..24, 5.0)`). Both conventions are inspectable in Data Lab (`/data`).

## Citation

- Ananda L. Freire, Guilherme A. Barreto, Marcus Veloso, and Antonio T. Varela (2009), _"Short-term memory mechanisms in neural network learning of robot navigation tasks: A case study"_, 6th Latin American Robotics Symposium (LARS), pp. 1–6.
- Sarah Madi and Riadh Baba-Ali (2019), _"Comparison of Classification Techniques for Wall Following Robot Navigation and Improvements to the KNN Algorithm"_, CS & IT-CSCP, pp. 73–87.
