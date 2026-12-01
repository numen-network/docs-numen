---
title: Hardhat 및 Foundry
description: 이더리움 개발 도구를 Numen에 연결하고 Sourcify에서 컨트랙트를 검증하며 네이티브 NUMN을 ERC20으로 다룹니다.
sidebar:
  order: 3
---

Numen은 `pallet-revive` 기반의 완전한 EVM을 실행합니다. 공개 RPC는 Substrate와 동일한 URL에서 Ethereum 네임스페이스를 함께 제공하므로 이더리움 도구에 네트워크 설정만 추가하면 바로 사용할 수 있습니다. 두 네트워크의 체인 ID와 엔드포인트는 [리소스](/ko/start/resources/) 페이지에서 확인할 수 있습니다.

## Hardhat

```js
// hardhat.config.js
networks: {
  numen: {
    type: "http",
    url: "https://rpc.numen-network.org",
    chainId: 32026,
  },
},
```

```bash
npx hardhat run scripts/deploy.js --network numen
```

## Foundry

```bash
cast chain-id --rpc-url https://rpc.numen-network.org
forge create --rpc-url https://rpc.numen-network.org --private-key $KEY --broadcast src/Token.sol:Token
```

## 컨트랙트 소스 코드 검증

Numen 메인넷(`32026`)과 테스트넷(`320261`)은 모두 [Sourcify](https://sourcify.dev)에 등록되어 있습니다. [Sourcify 검증 가이드](https://docs.sourcify.dev/docs/how-to-verify/)에 따라 Hardhat, Foundry 또는 웹 UI로 검증을 제출할 수 있습니다. Sourcify에서 소스 코드 일치가 확인되면 [익스플로러](https://explorer.numen-network.org)의 해당 컨트랙트 또는 토큰 페이지 **Contract** 탭에 구문 강조된 컨트랙트 파일이 자동으로 표시됩니다.

## ERC20으로 사용하는 네이티브 NUMN

네이티브 코인은 `0x0000000000000000000000000000000000000802` 주소에서 표준 ERC20 인터페이스(`name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve`, `allowance`)로 노출되며 balances 팰릿에 직접 연결됩니다. 컨트랙트는 래핑된 토큰(Wrapped Token) 없이도 이 인터페이스를 통해 네이티브 NUMN을 직접 전송할 수 있습니다. `balanceOf`는 동일 계정의 `eth_getBalance`와 일치하고 `totalSupply`는 온체인 네이티브 총발행량과 일치합니다.

동일한 컨트랙트에서 WETH9 스타일의 `deposit()`(`msg.value`를 그대로 환불해 순잔액 변화 없이 `Deposit` 이벤트를 발생시킴)과 EIP-2612 오프라인 서명 승인인 `permit`(`permit`, `nonces`, `DOMAIN_SEPARATOR`)도 지원합니다. 또한 [NUMN을 Substrate 계정으로 전송](/ko/wallet/transfer/#evm-확장-지갑-계정에서-numn-전송)할 수 있는 `withdraw(bytes32 dest, uint256 amount)`도 제공합니다.

표준 이더리움 프리컴파일 컨트랙트는 `0x1`부터 `0x8`까지 배치되어 있어 이더리움용으로 컴파일된 바이트코드를 수정 없이 그대로 사용할 수 있습니다.

## 가스, 수수료 및 스토리지 예치금

EVM 트랜잭션과 Substrate 트랜잭션은 동일한 혼잡 수수료 배수를 공유하며, 기본 전송이 21,000 가스 이내로 유지되도록 1000 gwei에 고정된 비율로 환산됩니다. 단일 트랜잭션 가스 한도는 16,777,216 가스(EIP-7825)입니다.

바이트코드를 배포하거나 새 컨트랙트 스토리지를 기록할 때는 바이트 수와 트라이(Trie) 항목 수에 비례해 환불 가능한 NUMN 스토리지 예치금이 잠깁니다. 온체인에 아직 코드가 없는 대용량 신규 컨트랙트(16~24 KB)를 처음 배포할 때는 약 4.4~6.2 NUMN이 소요되며, 기존 온체인 코드를 재사용할 때는 훨씬 적게 듭니다. 호출을 통해 스토리지가 해제되어 환불되는 예치금이 실행 수수료를 초과하면 트랜잭션 영수증의 `gasUsed`는 `0`으로 기록됩니다.

## RPC 및 실행 참고 사항

| 항목 | Numen에서의 동작 |
| --- | --- |
| `eth_getLogs` | 호출당 최대 1,024개 블록을 스캔하고 최대 10,000개의 로그를 반환합니다. 로그가 10,000개를 초과하면 오류 없이 잘리므로 이벤트가 많은 구간은 블록 범위를 좁혀 페이지 단위로 조회하세요 |
| `eth_subscribe` | `newHeads` 및 `logs`를 지원합니다(`logs`는 GRANDPA 완결 시점에 푸시됨). 필터 폴링(`eth_newFilter`, `eth_getFilterChanges`), `newPendingTransactions`, `txpool_*`, `trace_*`는 제공되지 않습니다 |
| 로컬 테스트 RPC | Numen 노드는 `evm_snapshot`, `evm_increaseTime`, Hardhat `loadFixture` 같은 로컬 개발 헬퍼를 지원하지 않습니다. 이러한 메서드가 필요한 단위 테스트는 Hardhat Network 또는 Foundry Anvil에서 실행하세요 |
| Substrate 컨트랙트 호출 | Substrate `nu…` 키로 서명된 컨트랙트 호출은 이더리움 트랜잭션 영수증을 생성하지 않습니다. 서드파티 EVM 인덱서에서는 보이지 않지만 Numen 익스플로러는 해당 로그와 토큰 전송을 정상적으로 인덱싱합니다 |
| `gas`가 지정된 `eth_call` | `eth_call`에 `gas` 필드를 명시적으로 전달하면 `from` 주소의 잔액이 `gas`와 기본 수수료의 곱 이상인지 검사합니다. 잔액이 없는 주소로 읽기 전용 시뮬레이션을 호출할 때는 `gas`를 생략하세요 |
| 블록당 체크포인트를 기록하는 토큰 | `eth_estimateGas`는 최신 블록에서 실행됩니다. 블록당 한 번 체크포인트를 기록하는 토큰(`ERC20Votes` 등)은 이미 해당 블록에 체크포인트가 기록되어 있으면 가스가 낮게 추정됩니다. 연속된 블록에서 트랜잭션을 보낼 때는 1.7배의 가스 여유분을 추가하세요 |
| 첫 `CREATE` 주소 충돌 | 서명된 트랜잭션을 보낸 적이 없는 새 주소가 첫 `CREATE` 배포에서 기존 주소와 충돌하면 실패한 배포는 논스(Nonce)를 증가시키지 않습니다. 먼저 해당 주소에서 일반 트랜잭션을 한 번 보내 논스를 증가시키세요 |

## 전체 예제

컨트랙트 배포, `0x0802`를 통한 전송, Substrate 계정으로의 출금을 다루는 Hardhat, Foundry, ethers v6, web3 v4 설정 예제는 numen 저장소의 [zombienet/evm-tooling](https://github.com/numen-network/numen/tree/master/zombienet/evm-tooling) 디렉터리에 있습니다. 예제를 실행하려면 로컬 개발 노드와 `eth-rpc`를 함께 실행하세요.

```bash
./numen --dev --rpc-cors all --eth-rpc http://127.0.0.1:8545
```

```bash
./eth-rpc --node-rpc-url ws://127.0.0.1:9944 --rpc-port 8545
```

예제에서는 해당 디렉터리 문서에 기재된 사전 충전된 이더리움 개발용 계정을 사용합니다. 이 개인키들은 공개되어 있으므로 메인넷이나 테스트넷에서는 절대 사용하지 마세요.
