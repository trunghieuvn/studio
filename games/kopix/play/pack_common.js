
  var Module = typeof Module != 'undefined' ? Module : {};

  Module['expectedDataFileDownloads'] ??= 0;
  Module['expectedDataFileDownloads']++;
  (() => {
    // Do not attempt to redownload the virtual filesystem data when in a pthread or a Wasm Worker context.
    var isPthread = typeof ENVIRONMENT_IS_PTHREAD != 'undefined' && ENVIRONMENT_IS_PTHREAD;
    var isWasmWorker = typeof ENVIRONMENT_IS_WASM_WORKER != 'undefined' && ENVIRONMENT_IS_WASM_WORKER;
    if (isPthread || isWasmWorker) return;
    var isNode = typeof process === 'object' && typeof process.versions === 'object' && typeof process.versions.node === 'string';
    function loadPackage(metadata) {

      var PACKAGE_PATH = '';
      if (typeof window === 'object') {
        PACKAGE_PATH = window['encodeURIComponent'](window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/')) + '/');
      } else if (typeof process === 'undefined' && typeof location !== 'undefined') {
        // web worker
        PACKAGE_PATH = encodeURIComponent(location.pathname.substring(0, location.pathname.lastIndexOf('/')) + '/');
      }
      var PACKAGE_NAME = 'pack_common.data';
      var REMOTE_PACKAGE_BASE = 'pack_common.data';
      var REMOTE_PACKAGE_NAME = Module['locateFile'] ? Module['locateFile'](REMOTE_PACKAGE_BASE, '') : REMOTE_PACKAGE_BASE;
var REMOTE_PACKAGE_SIZE = metadata['remote_package_size'];

      function fetchRemotePackage(packageName, packageSize, callback, errback) {
        if (isNode) {
          require('fs').readFile(packageName, (err, contents) => {
            if (err) {
              errback(err);
            } else {
              callback(contents.buffer);
            }
          });
          return;
        }
        Module['dataFileDownloads'] ??= {};
        fetch(packageName)
          .catch((cause) => Promise.reject(new Error(`Network Error: ${packageName}`, {cause}))) // If fetch fails, rewrite the error to include the failing URL & the cause.
          .then((response) => {
            if (!response.ok) {
              return Promise.reject(new Error(`${response.status}: ${response.url}`));
            }

            if (!response.body && response.arrayBuffer) { // If we're using the polyfill, readers won't be available...
              return response.arrayBuffer().then(callback);
            }

            const reader = response.body.getReader();
            const iterate = () => reader.read().then(handleChunk).catch((cause) => {
              return Promise.reject(new Error(`Unexpected error while handling : ${response.url} ${cause}`, {cause}));
            });

            const chunks = [];
            const headers = response.headers;
            const total = Number(headers.get('Content-Length') ?? packageSize);
            let loaded = 0;

            const handleChunk = ({done, value}) => {
              if (!done) {
                chunks.push(value);
                loaded += value.length;
                Module['dataFileDownloads'][packageName] = {loaded, total};

                let totalLoaded = 0;
                let totalSize = 0;

                for (const download of Object.values(Module['dataFileDownloads'])) {
                  totalLoaded += download.loaded;
                  totalSize += download.total;
                }

                Module['setStatus']?.(`Downloading data... (${totalLoaded}/${totalSize})`);
                return iterate();
              } else {
                const packageData = new Uint8Array(chunks.map((c) => c.length).reduce((a, b) => a + b, 0));
                let offset = 0;
                for (const chunk of chunks) {
                  packageData.set(chunk, offset);
                  offset += chunk.length;
                }
                callback(packageData.buffer);
              }
            };

            Module['setStatus']?.('Downloading data...');
            return iterate();
          });
      };

      function handleError(error) {
        console.error('package error:', error);
      };

    function runWithFS(Module) {

      function assert(check, msg) {
        if (!check) throw msg + new Error().stack;
      }
Module['FS_createPath']("/", "Bosses", true, true);
Module['FS_createPath']("/Bosses", "fx", true, true);
Module['FS_createPath']("/", "Sound", true, true);
Module['FS_createPath']("/Sound", "music", true, true);
Module['FS_createPath']("/", "TileMap", true, true);
Module['FS_createPath']("/TileMap", "coop", true, true);
Module['FS_createPath']("/", "pad", true, true);

      /** @constructor */
      function DataRequest(start, end, audio) {
        this.start = start;
        this.end = end;
        this.audio = audio;
      }
      DataRequest.prototype = {
        requests: {},
        open: function(mode, name) {
          this.name = name;
          this.requests[name] = this;
          Module['addRunDependency'](`fp ${this.name}`);
        },
        send: function() {},
        onload: function() {
          var byteArray = this.byteArray.subarray(this.start, this.end);
          this.finish(byteArray);
        },
        finish: function(byteArray) {
          var that = this;
          // canOwn this data in the filesystem, it is a slide into the heap that will never change
          Module['FS_createDataFile'](this.name, null, byteArray, true, true, true);
          Module['removeRunDependency'](`fp ${that.name}`);
          this.requests[this.name] = null;
        }
      };

      var files = metadata['files'];
      for (var i = 0; i < files.length; ++i) {
        new DataRequest(files[i]['start'], files[i]['end'], files[i]['audio'] || 0).open('GET', files[i]['filename']);
      }

        var PACKAGE_UUID = metadata['package_uuid'];
        var IDB_RO = "readonly";
        var IDB_RW = "readwrite";
        var DB_NAME = "KOPIX_PACKS";
        var DB_VERSION = 1;
        var METADATA_STORE_NAME = 'METADATA';
        var PACKAGE_STORE_NAME = 'PACKAGES';
        function openDatabase(callback, errback) {
          if (isNode) {
            return errback();
          }
          var indexedDB;
          if (typeof window === 'object') {
            indexedDB = window.indexedDB || window.mozIndexedDB || window.webkitIndexedDB || window.msIndexedDB;
          } else if (typeof location !== 'undefined') {
            // worker
            indexedDB = self.indexedDB;
          } else {
            throw 'using IndexedDB to cache data can only be done on a web page or in a web worker';
          }
          try {
            var openRequest = indexedDB.open(DB_NAME, DB_VERSION);
          } catch (e) {
            return errback(e);
          }
          openRequest.onupgradeneeded = (event) => {
            var db = /** @type {IDBDatabase} */ (event.target.result);

            if (db.objectStoreNames.contains(PACKAGE_STORE_NAME)) {
              db.deleteObjectStore(PACKAGE_STORE_NAME);
            }
            var packages = db.createObjectStore(PACKAGE_STORE_NAME);

            if (db.objectStoreNames.contains(METADATA_STORE_NAME)) {
              db.deleteObjectStore(METADATA_STORE_NAME);
            }
            var metadata = db.createObjectStore(METADATA_STORE_NAME);
          };
          openRequest.onsuccess = (event) => {
            var db = /** @type {IDBDatabase} */ (event.target.result);
            callback(db);
          };
          openRequest.onerror = (error) => errback(error);
        };

        // This is needed as chromium has a limit on per-entry files in IndexedDB
        // https://cs.chromium.org/chromium/src/content/renderer/indexed_db/webidbdatabase_impl.cc?type=cs&sq=package:chromium&g=0&l=177
        // https://cs.chromium.org/chromium/src/out/Debug/gen/third_party/blink/public/mojom/indexeddb/indexeddb.mojom.h?type=cs&sq=package:chromium&g=0&l=60
        // We set the chunk size to 64MB to stay well-below the limit
        var CHUNK_SIZE = 64 * 1024 * 1024;

        function cacheRemotePackage(
          db,
          packageName,
          packageData,
          packageMeta,
          callback,
          errback
        ) {
          var transactionPackages = db.transaction([PACKAGE_STORE_NAME], IDB_RW);
          var packages = transactionPackages.objectStore(PACKAGE_STORE_NAME);
          var chunkSliceStart = 0;
          var nextChunkSliceStart = 0;
          var chunkCount = Math.ceil(packageData.byteLength / CHUNK_SIZE);
          var finishedChunks = 0;
          for (var chunkId = 0; chunkId < chunkCount; chunkId++) {
            nextChunkSliceStart += CHUNK_SIZE;
            var putPackageRequest = packages.put(
              packageData.slice(chunkSliceStart, nextChunkSliceStart),
              `package/${packageName}/${chunkId}`
            );
            chunkSliceStart = nextChunkSliceStart;
            putPackageRequest.onsuccess = (event) => {
              finishedChunks++;
              if (finishedChunks == chunkCount) {
                var transaction_metadata = db.transaction(
                  [METADATA_STORE_NAME],
                  IDB_RW
                );
                var metadata = transaction_metadata.objectStore(METADATA_STORE_NAME);
                var putMetadataRequest = metadata.put(
                  {
                    'uuid': packageMeta.uuid,
                    'chunkCount': chunkCount
                  },
                  `metadata/${packageName}`
                );
                putMetadataRequest.onsuccess = (event) =>  callback(packageData);
                putMetadataRequest.onerror = (error) => errback(error);
              }
            };
            putPackageRequest.onerror = (error) => errback(error);
          }
        }

        /* Check if there's a cached package, and if so whether it's the latest available */
        function checkCachedPackage(db, packageName, callback, errback) {
          var transaction = db.transaction([METADATA_STORE_NAME], IDB_RO);
          var metadata = transaction.objectStore(METADATA_STORE_NAME);
          var getRequest = metadata.get(`metadata/${packageName}`);
          getRequest.onsuccess = (event) => {
            var result = event.target.result;
            if (!result) {
              return callback(false, null);
            } else {
              return callback(PACKAGE_UUID === result['uuid'], result);
            }
          };
          getRequest.onerror = (error) => errback(error);
        }

        function fetchCachedPackage(db, packageName, metadata, callback, errback) {
          var transaction = db.transaction([PACKAGE_STORE_NAME], IDB_RO);
          var packages = transaction.objectStore(PACKAGE_STORE_NAME);

          var chunksDone = 0;
          var totalSize = 0;
          var chunkCount = metadata['chunkCount'];
          var chunks = new Array(chunkCount);

          for (var chunkId = 0; chunkId < chunkCount; chunkId++) {
            var getRequest = packages.get(`package/${packageName}/${chunkId}`);
            getRequest.onsuccess = (event) => {
              if (!event.target.result) {
                errback(new Error(`CachedPackageNotFound for: ${packageName}`));
                return;
              }
              // If there's only 1 chunk, there's nothing to concatenate it with so we can just return it now
              if (chunkCount == 1) {
                callback(event.target.result);
              } else {
                chunksDone++;
                totalSize += event.target.result.byteLength;
                chunks.push(event.target.result);
                if (chunksDone == chunkCount) {
                  if (chunksDone == 1) {
                    callback(event.target.result);
                  } else {
                    var tempTyped = new Uint8Array(totalSize);
                    var byteOffset = 0;
                    for (var chunkId in chunks) {
                      var buffer = chunks[chunkId];
                      tempTyped.set(new Uint8Array(buffer), byteOffset);
                      byteOffset += buffer.byteLength;
                      buffer = undefined;
                    }
                    chunks = undefined;
                    callback(tempTyped.buffer);
                    tempTyped = undefined;
                  }
                }
              }
            };
            getRequest.onerror = (error) => errback(error);
          }
        }

      function processPackageData(arrayBuffer) {
        assert(arrayBuffer, 'Loading data file failed.');
        assert(arrayBuffer.constructor.name === ArrayBuffer.name, 'bad input to processPackageData');
        var byteArray = new Uint8Array(arrayBuffer);
        var curr;
        // Reuse the bytearray from the XHR as the source for file reads.
          DataRequest.prototype.byteArray = byteArray;
          var files = metadata['files'];
          for (var i = 0; i < files.length; ++i) {
            DataRequest.prototype.requests[files[i].filename].onload();
          }          Module['removeRunDependency']('datafile_pack_common.data');

      };
      Module['addRunDependency']('datafile_pack_common.data');

      Module['preloadResults'] ??= {};

        function preloadFallback(error) {
          console.error(error);
          console.error('falling back to default preload behavior');
          fetchRemotePackage(REMOTE_PACKAGE_NAME, REMOTE_PACKAGE_SIZE, processPackageData, handleError);
        };

        openDatabase(
          (db) => checkCachedPackage(db, PACKAGE_PATH + PACKAGE_NAME,
              (useCached, metadata) => {
                Module['preloadResults'][PACKAGE_NAME] = {fromCache: useCached};
                if (useCached) {
                  fetchCachedPackage(db, PACKAGE_PATH + PACKAGE_NAME, metadata, processPackageData, preloadFallback);
                } else {
                  fetchRemotePackage(REMOTE_PACKAGE_NAME, REMOTE_PACKAGE_SIZE,
                    (packageData) => {
                      cacheRemotePackage(db, PACKAGE_PATH + PACKAGE_NAME, packageData, {uuid:PACKAGE_UUID}, processPackageData,
                        (error) => {
                          console.error(error);
                          processPackageData(packageData);
                        });
                    }
                  , preloadFallback);
                }
              }, preloadFallback)
        , preloadFallback);

        Module['setStatus']?.('Downloading...');

    }
    if (Module['calledRun']) {
      runWithFS(Module);
    } else {
      (Module['preRun'] ??= []).push(runWithFS); // FS is not initialized yet, wait for it
    }

    }
    loadPackage({"files": [{"filename": "/Bosses/ashensovereign.png", "start": 0, "end": 1459}, {"filename": "/Bosses/bramblehorn.png", "start": 1459, "end": 3045}, {"filename": "/Bosses/fx/pfx_bless.png", "start": 3045, "end": 144803}, {"filename": "/Bosses/fx/pfx_claw.png", "start": 144803, "end": 166532}, {"filename": "/Bosses/fx/pfx_crit.png", "start": 166532, "end": 243388}, {"filename": "/Bosses/fx/pfx_implode.png", "start": 243388, "end": 455131}, {"filename": "/Bosses/fx/pfx_portal.png", "start": 455131, "end": 648133}, {"filename": "/Bosses/fx/pfx_rage.png", "start": 648133, "end": 692243}, {"filename": "/Bosses/fx/pfx_slam.png", "start": 692243, "end": 872877}, {"filename": "/Bosses/fx/pfx_spark.png", "start": 872877, "end": 895124}, {"filename": "/Bosses/hollowwing.png", "start": 895124, "end": 896823}, {"filename": "/Bosses/mossjaw.png", "start": 896823, "end": 898349}, {"filename": "/Bosses/rimefang.png", "start": 898349, "end": 899593}, {"filename": "/Bosses/runecolossus.png", "start": 899593, "end": 901244}, {"filename": "/Bosses/stormbell.png", "start": 901244, "end": 902847}, {"filename": "/Dinosaur.plist", "start": 902847, "end": 996330}, {"filename": "/Dinosaur.png", "start": 996330, "end": 1195637}, {"filename": "/Enemies.plist", "start": 1195637, "end": 1264653}, {"filename": "/Enemies.png", "start": 1264653, "end": 1311346}, {"filename": "/Enemies2.plist", "start": 1311346, "end": 1474589}, {"filename": "/Enemies2.png", "start": 1474589, "end": 1586618}, {"filename": "/FixedObstacle.png", "start": 1586618, "end": 1587179}, {"filename": "/Sound/attack1.ogg", "start": 1587179, "end": 1593960, "audio": 1}, {"filename": "/Sound/attack2.ogg", "start": 1593960, "end": 1601317, "audio": 1}, {"filename": "/Sound/attack3.ogg", "start": 1601317, "end": 1610257, "audio": 1}, {"filename": "/Sound/dash.ogg", "start": 1610257, "end": 1618872, "audio": 1}, {"filename": "/Sound/demon_hurt.ogg", "start": 1618872, "end": 1625730, "audio": 1}, {"filename": "/Sound/demondash.ogg", "start": 1625730, "end": 1634828, "audio": 1}, {"filename": "/Sound/demondie.ogg", "start": 1634828, "end": 1642839, "audio": 1}, {"filename": "/Sound/dino_bullet.ogg", "start": 1642839, "end": 1649075, "audio": 1}, {"filename": "/Sound/dino_dash.ogg", "start": 1649075, "end": 1656019, "audio": 1}, {"filename": "/Sound/dino_hurt.ogg", "start": 1656019, "end": 1663524, "audio": 1}, {"filename": "/Sound/dino_move.ogg", "start": 1663524, "end": 1669634, "audio": 1}, {"filename": "/Sound/dino_splitlava.ogg", "start": 1669634, "end": 1679029, "audio": 1}, {"filename": "/Sound/dino_wall.ogg", "start": 1679029, "end": 1684379, "audio": 1}, {"filename": "/Sound/dragon_attack.ogg", "start": 1684379, "end": 1691884, "audio": 1}, {"filename": "/Sound/dragon_hurt.ogg", "start": 1691884, "end": 1698908, "audio": 1}, {"filename": "/Sound/dragondie.ogg", "start": 1698908, "end": 1710009, "audio": 1}, {"filename": "/Sound/energychargeup2.ogg", "start": 1710009, "end": 1723623, "audio": 1}, {"filename": "/Sound/hurt3.ogg", "start": 1723623, "end": 1729811, "audio": 1}, {"filename": "/Sound/itempickup.ogg", "start": 1729811, "end": 1736042, "audio": 1}, {"filename": "/Sound/jump.ogg", "start": 1736042, "end": 1742428, "audio": 1}, {"filename": "/Sound/music/bonus.mp3", "start": 1742428, "end": 2237127, "audio": 1}, {"filename": "/Sound/music/victory.mp3", "start": 2237127, "end": 2774014, "audio": 1}, {"filename": "/Sound/obstacle_bullet.ogg", "start": 2774014, "end": 2778959, "audio": 1}, {"filename": "/Sound/obstacle_destroy.ogg", "start": 2778959, "end": 2788140, "audio": 1}, {"filename": "/Sound/portal_destroy.ogg", "start": 2788140, "end": 2795558, "audio": 1}, {"filename": "/Sound/portal_spawn.ogg", "start": 2795558, "end": 2800479, "audio": 1}, {"filename": "/Sound/range_die.ogg", "start": 2800479, "end": 2808441, "audio": 1}, {"filename": "/Sound/range_hurt.ogg", "start": 2808441, "end": 2814786, "audio": 1}, {"filename": "/Sound/rangeattack.ogg", "start": 2814786, "end": 2822212, "audio": 1}, {"filename": "/Sound/rollingstone.ogg", "start": 2822212, "end": 2844559, "audio": 1}, {"filename": "/Sound/rollingstone_destroy.ogg", "start": 2844559, "end": 2851314, "audio": 1}, {"filename": "/Sound/shootbig.ogg", "start": 2851314, "end": 2858548, "audio": 1}, {"filename": "/Sound/shootsmall.ogg", "start": 2858548, "end": 2864899, "audio": 1}, {"filename": "/Sound/skeleton_die.ogg", "start": 2864899, "end": 2873069, "audio": 1}, {"filename": "/Sound/skeleton_hurt.ogg", "start": 2873069, "end": 2879018, "audio": 1}, {"filename": "/Sound/walljump.ogg", "start": 2879018, "end": 2886565, "audio": 1}, {"filename": "/Sound/wallkeep.ogg", "start": 2886565, "end": 2891969, "audio": 1}, {"filename": "/Sound/zero_abilitydash.ogg", "start": 2891969, "end": 2901813, "audio": 1}, {"filename": "/Sound/zero_die.ogg", "start": 2901813, "end": 2908665, "audio": 1}, {"filename": "/Sound/zero_fly.ogg", "start": 2908665, "end": 3004374, "audio": 1}, {"filename": "/Sound/zero_leave.ogg", "start": 3004374, "end": 3012274, "audio": 1}, {"filename": "/Sound/zero_movingobstacle.ogg", "start": 3012274, "end": 3017910, "audio": 1}, {"filename": "/Sound/zero_transform.ogg", "start": 3017910, "end": 3034460, "audio": 1}, {"filename": "/TileMap/coop/c01_01.tmx", "start": 3034460, "end": 3052849}, {"filename": "/TileMap/coop/c01_02.tmx", "start": 3052849, "end": 3072321}, {"filename": "/TileMap/coop/c01_03.tmx", "start": 3072321, "end": 3091189}, {"filename": "/TileMap/coop/c01_04.tmx", "start": 3091189, "end": 3112270}, {"filename": "/TileMap/coop/c01_05.tmx", "start": 3112270, "end": 3137857}, {"filename": "/TileMap/coop/c01_06.tmx", "start": 3137857, "end": 3160256}, {"filename": "/TileMap/coop/c01_07.tmx", "start": 3160256, "end": 3181594}, {"filename": "/TileMap/coop/c01_08.tmx", "start": 3181594, "end": 3203025}, {"filename": "/TileMap/coop/c01_09.tmx", "start": 3203025, "end": 3223112}, {"filename": "/TileMap/coop/c01_10.tmx", "start": 3223112, "end": 3251052}, {"filename": "/TileMap/coop/coop_bg_w01.png", "start": 3251052, "end": 3298362}, {"filename": "/TileMap/coop/coop_tiles.png", "start": 3298362, "end": 3308049}, {"filename": "/UpgradeButton.plist", "start": 3308049, "end": 3354850}, {"filename": "/UpgradeButton.png", "start": 3354850, "end": 3421785}, {"filename": "/pad/icon.png", "start": 3421785, "end": 3445624}, {"filename": "/pad/index.html", "start": 3445624, "end": 3471459}, {"filename": "/pad/manifest.webmanifest", "start": 3471459, "end": 3471763}], "remote_package_size": 3471763, "package_uuid": "sha256-ad6d8bac296fd830377b40929a3bbf9534e605b6bb73483ecc4026d0e3d072e7"});

  })();
