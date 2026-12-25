var fs = require('fs');
var execFile = require('child_process').execFile;
var path = require('path');

var HEAP_OPTION = /^-X(mx|ms|ss)\d+[kKmMgG]?$/;

function checkSrc(src, callback) {

  if (!Array.isArray(src))
    return callback('Source is not an Array');

  else if (src.length < 2)
    return callback('There must be atleast 2 input files');

  var norm_src = [];

  for (var i = 0; i < src.length; i++) {

    if (typeof(src[i]) === 'string') {

      /*
      //Check if source file exists

      fs.stat(src[i],function(err,stats){

        if(err)
          return callback('Can\'t access file : ' + src[i]);

        if(!stats.isFile())
          return callback(src[i] + ' is not a File');

      });*/

      norm_src.push(src[i]);

    } else
      return callback(`Source : ${src[i]} + , is not a file name`);

  }

  callback(null, norm_src);

}

// Only JVM memory sizing options are accepted: other JVM options (for example
// -XX:OnOutOfMemoryError or -javaagent) can run arbitrary commands or code.
function parseJavaArgs(javaArgs) {

  if (javaArgs === undefined || javaArgs === null)
    return [];

  if (typeof javaArgs === 'number') {
    if (!Number.isInteger(javaArgs) || javaArgs <= 0)
      return null;
    return [`-Xmx${javaArgs}m`];
  }

  if (typeof javaArgs !== 'string')
    return null;

  var options = javaArgs.trim().split(/\s+/).filter(Boolean);

  for (var i = 0; i < options.length; i++) {
    if (!HEAP_OPTION.test(options[i]))
      return null;
  }

  return options;

}

module.exports = function(src, dest, javaArgs, callback) {

  var dirPathArr = __dirname.split(path.sep);

  dirPathArr.pop();
  dirPathArr.push('jar');
  dirPathArr.push('pdfbox.jar');

  var jarPath = dirPathArr.join(path.sep);

  if (typeof javaArgs === 'function') {
    callback = javaArgs;
    javaArgs = undefined;
  }

  var javaOptions = parseJavaArgs(javaArgs);

  if (javaOptions === null)
    return callback(`Unsupported Java options : ${javaArgs}`);

  if (typeof dest !== 'string')
    return callback(`Destination : ${dest} , is not a file name`);

  checkSrc(src, function(err, norm_src) {

    if (err)
      return callback(err);

    var args = javaOptions.concat(['-jar', jarPath, 'PDFMerger'], norm_src, [dest]);

    var child = execFile('java', args, function(err, stdout, stderr) {

      if (err)
        return callback(err);

      callback(null);

    });

    child.on('error', function(err) {
      return callback(`Execution problem. ${err}`);
    });

  });

};
