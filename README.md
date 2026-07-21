# MULTIVERSE WHO? 🛸

> Rick and Morty 캐릭터를 맞히며 차원을 누비는 웹 퀴즈 게임

![MULTIVERSE WHO? 게임 화면](assets/gameplay.png)

**[게임 시작하기](http://127.0.0.1:4173/)** · **[Rick and Morty API](https://rickandmortyapi.com/)**

## 소개

`MULTIVERSE WHO?`는 랜덤으로 등장하는 Rick and Morty 캐릭터의 이름을 맞히는 브라우저 퀴즈입니다. 포털을 통과하듯 다음 문제로 이동하며, 최고 점수에 도전해 보세요.

## 플레이 방법

1. **차원 이동 시작** 버튼을 눌러 퀴즈를 시작합니다.
2. 캐릭터 이미지를 보고 네 개의 이름 중 정답을 고릅니다.
3. 정답마다 **100점**을 획득합니다.
4. 목숨 세 개를 모두 잃으면 게임이 종료됩니다.

## 주요 기능

- 무작위 캐릭터와 선택지 생성
- 점수, 목숨, 게임 종료 화면
- `localStorage` 기반 최고 점수 저장
- 다음 문제 미리 불러오기
- 키보드와 모바일 환경에 맞춘 반응형 인터페이스
- Rick and Morty API를 이용한 최신 캐릭터 데이터

## 실행하기

별도 설치나 빌드 과정 없이 정적 파일을 HTTP 서버로 열면 됩니다.

```powershell
python -m http.server 4173
```

그다음 브라우저에서 [http://127.0.0.1:4173](http://127.0.0.1:4173)을 엽니다.

## 기술

- HTML5
- CSS3
- Vanilla JavaScript
- [Rick and Morty API](https://rickandmortyapi.com/)

## 참고

이 프로젝트는 비공식 팬 메이드 퀴즈입니다. Rick and Morty 관련 상표와 캐릭터 권리는 각 권리자에게 있습니다.
