const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

// Windows OneDrive Files On-Demand sets ReparsePoint attributes that Node's
// fs.readdir(withFileTypes) misreports as symlinks even when lstat says false,
// causing Metro's readlink() to fail with EINVAL.
if (process.platform === 'win32' && !fs.__oneDrivePatched) {
  fs.__oneDrivePatched = true;
  const origReaddir = fs.readdir;
  fs.readdir = function patchedReaddir(dirPath, options, cb) {
    let opts = options;
    let callback = cb;
    if (typeof options === 'function') {
      callback = options;
      opts = undefined;
    }
    if (!opts || !opts.withFileTypes) {
      return origReaddir.call(this, dirPath, options, cb);
    }
    return origReaddir.call(this, dirPath, opts, (err, entries) => {
      if (err || !Array.isArray(entries)) {
        return callback(err, entries);
      }
      for (const entry of entries) {
        if (typeof entry.isSymbolicLink === 'function' && entry.isSymbolicLink()) {
          try {
            const st = fs.lstatSync(path.join(String(dirPath), entry.name));
            if (!st.isSymbolicLink()) {
              const isDir = st.isDirectory();
              const isFile = st.isFile();
              entry.isSymbolicLink = () => false;
              entry.isDirectory = () => isDir;
              entry.isFile = () => isFile;
            }
          } catch {
            // Keep original entry methods if lstat fails
          }
        }
      }
      return callback(null, entries);
    });
  };
}

const config = getDefaultConfig(__dirname);

module.exports = config;
