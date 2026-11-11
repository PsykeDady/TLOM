import React, { useContext } from "react";
import { SessionContext } from "../context/session.context";

function LoginComponent () {

	let sessionContext = useContext(SessionContext)

	return <div className="container rounded primary-bg pb-3 pt-1">
		<div className="row">
			<div className="col-12 text-center foreground-fg">
				<h2>{"Login/Registration"}</h2>
			</div>
		</div>
		<div className="row">
			<div className="col-10 offset-1">
				<hr className="foreground-fg"/>
			</div>
		</div>
		<div className="row mt-5 mb-2">
			<div className="col-12">
				<button className="btn btn-success col-10 offset-1 fw-bolder" onClick={sessionContext.login}>
					Sign in
				</button>
			</div>
		</div>
	</div>
} export default LoginComponent; 