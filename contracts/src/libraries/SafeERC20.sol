// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {IERC20} from "../interfaces/IERC20.sol";

/// @title Lightweight SafeERC20 helper inspired by OpenZeppelin
/// @notice Reverts when a token call fails or returns false
library SafeERC20 {
    function safeTransfer(IERC20 token, address to, uint256 value) internal {
        _callOptionalReturn(token, abi.encodeWithSelector(token.transfer.selector, to, value));
    }

    function safeTransferFrom(IERC20 token, address from, address to, uint256 value) internal {
        _callOptionalReturn(token, abi.encodeWithSelector(token.transferFrom.selector, from, to, value));
    }

    function _callOptionalReturn(IERC20 token, bytes memory data) private {
        (bool success, bytes memory returndata) = address(token).call(data);
        require(success, "TOKEN_CALL_FAILED");
        if (returndata.length > 0) {
            require(abi.decode(returndata, (bool)), "TOKEN_CALL_FALSE");
        }
    }
}
