import "./profile-icon.css";
import "../../../styles/general.css";


import {useState} from "react";
export const ProfileButton = ({username, src, isLoading, loggedIn}) => {
    const [mouseOnMenu ,setMouseOnMenu] = useState(false);


    let timer;
    const hideWithTimeout = () => {
        timer = setTimeout(() => setMouseOnMenu(false) , 350);
    }

    const cancelTimeout = () => {
        if(timer !== null) clearTimeout(timer);
    }

    const logout = async (e) => {
        e.preventDefault();
        const response = await fetch("/api/logout", {
            method: "POST",
            headers: {"Content-Type": "application/json"}
        });

        if(response.status !== 201){
            const data = await response.json();
            window.location.href=`/htmls/errors/${data.error.status}`;
            return;
        }
        window.location.reload();

    }

    return(
        <>
            {!isLoading && loggedIn &&
                <li className={"user-icon-container"}
                    onMouseEnter={() => {setMouseOnMenu(true); cancelTimeout() } }
                    onMouseLeave={() => hideWithTimeout()}
                    onClick={() => {setMouseOnMenu(prevState => !prevState); cancelTimeout()}}
                >
                    <section>
                        <h3>{username}</h3>
                        <img src={src} alt={"user-icon"} className={"user-icon-img"} loading={"lazy"}/>
                    </section>

                    {mouseOnMenu && <div className={"account-actions"}>
                        <a href={"/htmls/account.html"}>account</a>
                        <a className={"logout-btn"} onClick={(e) => {void logout(e)}}>logout</a>
                    </div>}
            </li>
            }

            {!isLoading && !loggedIn &&
                <li className={"logged-out"}>
                <h3><a href={"./login.html"}>LOGIN/REGISTER</a></h3>
            </li>
            }

            {isLoading &&
                <li className={"smaller-loading"}>
                <p>loading...</p>
            </li>
            }

        </>
    )
}

const ProfileMenu = ({isExtended = false}) => {
    return (
        <>
            <div className={"user-profile-menu"}>
                <button className={"settings-btn"}> <a href={"/settings"}> settings </a> </button>
                <button className={"logout-btn"}><a href={"/api/logout"}> logout</a></button>
            </div>
        </>
    )
}

