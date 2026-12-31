import * as migration_20261223_114717 from './20261223_114717';
import * as migration_20261230_184114_midia_s3 from './20261230_184114_midia_s3';

export const migrations = [
  {
    up: migration_20261223_114717.up,
    down: migration_20261223_114717.down,
    name: '20261223_114717',
  },
  {
    up: migration_20261230_184114_midia_s3.up,
    down: migration_20261230_184114_midia_s3.down,
    name: '20261230_184114_midia_s3'
  },
];
