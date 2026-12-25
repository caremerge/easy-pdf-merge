var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var merge = require(`./index.js`);

var first = `test${path.sep}github cheat sheet.pdf`;
var second = `test${path.sep}text_extraction.pdf`;

function shellSyntaxCases(marker, out) {
  var cmd = `touch ${marker}`;
  return [
    ['source command substitution', [`$(${cmd})`, second], out],
    ['source backticks', [`\`${cmd}\``, second], out],
    ['source quote breakout', [`x"; ${cmd}; echo "`, second], out],
    ['destination command substitution', [first, second], `$(${cmd})`],
    ['destination backticks', [first, second], `\`${cmd}\``],
    ['destination quote breakout', [first, second], `out"; ${cmd}; echo "`],
    ['java options command substitution', [first, second], out, `$(${cmd})`],
    ['java options command separator', [first, second], out, `; ${cmd}; #`],
    ['java options OnOutOfMemoryError', [first, second], out, `-Xmx1m -XX:OnOutOfMemoryError=${cmd}`]
  ];
}

function testShellSyntaxIsNotExecuted(done) {
  var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'easy-pdf-merge-'));
  var marker = path.join(dir, 'executed');
  var cases = shellSyntaxCases(marker, path.join(dir, 'out.pdf'));

  (function next(i) {
    if (i >= cases.length) {
      fs.rmSync(dir, { recursive: true, force: true });
      return done();
    }
    var name = cases[i][0];
    merge.apply(null, cases[i].slice(1).concat(function() {
      assert.ok(!fs.existsSync(marker), `${name}: merge argument was run as a command`);
      next(i + 1);
    }));
  })(0);
}

function testUnsupportedJavaOptionsAreRejected(done) {
  merge([first, second], `test${path.sep}Out.pdf`, '-javaagent:agent.jar', function(err) {
    assert.ok(err, 'expected unsupported Java options to be rejected');
    done();
  });
}

function testMergeWithHeapLimit(done) {
  var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'easy-pdf-merge-'));
  var out = path.join(dir, 'out.pdf');
  merge([first, second], out, '-Xmx256m', function(err) {
    assert.ifError(err);
    assert.ok(fs.existsSync(out), 'expected merged PDF to be written');
    fs.rmSync(dir, { recursive: true, force: true });
    done();
  });
}

testShellSyntaxIsNotExecuted(function() {
  testUnsupportedJavaOptionsAreRejected(function() {
    testMergeWithHeapLimit(function() {
      merge([first, second], `test${path.sep}Out.pdf`, function(err) {

        if (err)
          return console.log(err);

        console.log("Success");
      });
    });
  });
});
