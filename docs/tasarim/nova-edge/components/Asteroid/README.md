# Asteroid

Her Nova Edge projesinin bir köşesinde süzülen ve tıklanınca turuncu kılıçla ikiye biçilen easter egg.

- **Yer:** Sayfanın bir köşesi ya da footer. İçeriğin üstüne binmez, dikkat dağıtmaz. Boyutu 32–72px.
- **Bekleme:** 6 saniyede bir tur atan yavaş süzülme ve dönüş.
- **Tıklama:** 120ms'lik turuncu kılıç vuruşu (çapraz çizgi), ardından asteroid iki yarıya ayrılıp savrulur ve 14 turuncu parçacık saçılır (600ms). 1.2 saniye sonra yeni asteroid gelir.
- **Sayaç:** `yok edilen asteroid: n`, `mono` font, `kul` renk. İstersen localStorage'da sakla; her ziyaretçinin kendi rekoru olur.
- **Renkler:** Gövde `asteroid`, kraterler `asteroid-krater`, vuruş ve parçacıklar `kivilcim`. Patlama anı o ekranın tek turuncusudur.
- **Erişilebilirlik:** Bir `<button>` olarak yazılır, etiketi "Asteroidi yok et". `prefers-reduced-motion` açıksa süzülme ve parçacıklar kapanır; ikiye ayrılma anlık olur.
- Kullanıcı tıklamazsa hiçbir şey olmaz. Easter egg kendini göstermeye çalışmaz.
