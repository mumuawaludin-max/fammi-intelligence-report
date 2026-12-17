import test from 'node:test';
import assert from 'node:assert/strict';
import { calonUsername, dasarUsername, pilihUsername, sekolahSudahAda, teksKirim } from './akunTtd.js';

test('dasarUsername: huruf kecil dan angka saja, paling panjang 24', () => {
  assert.equal(dasarUsername('SD Telkom Makassar'), 'sdtelkommakassar');
  assert.equal(dasarUsername("  SMP Islam Al-Mu'min 2  "), 'smpislamalmumin2');
  assert.equal(dasarUsername('Sekolah Dasar Negeri Contoh Panjang Sekali'), 'sekolahdasarnegericontoh');
  assert.equal(dasarUsername('!!!'), 'sekolah');
});

test('pilihUsername: lewati username yang sudah dipakai', () => {
  assert.equal(pilihUsername('SD Telkom Makassar', []), 'sdtelkommakassar.ttd');
  assert.equal(pilihUsername('SD Telkom Makassar', ['SDTelkomMakassar.ttd']), 'sdtelkommakassar2.ttd');
  assert.equal(pilihUsername('SD A', calonUsername('SD A')), null);
});

test('sekolahSudahAda: abaikan beda huruf besar dan spasi', () => {
  const akun = [{ nama: 'SD Telkom  Makassar' }];
  assert.ok(sekolahSudahAda('sd telkom makassar', akun));
  assert.ok(!sekolahSudahAda('SD Telkom Bandung', akun));
  assert.ok(!sekolahSudahAda('', akun));
});

test('teksKirim: memuat alamat, username, dan PIN', () => {
  const t = teksKirim({ nama: 'SD Contoh', username: 'sdcontoh.ttd', pin: '012345', alamat: 'https://fammi.id' });
  assert.match(t, /Username: sdcontoh\.ttd/);
  assert.match(t, /PIN: 012345/);
  assert.match(t, /https:\/\/fammi\.id/);
});
