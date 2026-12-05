import { useNavigate, NavLink } from "react-router-dom";
import React, { useState, useEffect } from "react";
import axios from "axios";
import AOS from "aos";
import "aos/dist/aos.css";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";
import ReCAPTCHA from "react-google-recaptcha";

import "../../public/CSS/Body.css";
import "../../public/CSS/Home.css";

const RECAPTCHA_SITEKEY = "6LeIxdAqAAAAAL7KZ-w6vRReOl-mFlmGkcybGDIS";

const trustPoints = [
  { icon: "fa-solid fa-shield-halved", text: "OTP-verified login" },
  { icon: "fa-solid fa-bolt", text: "Instant money transfer" },
  { icon: "fa-solid fa-file-pdf", text: "PDF & email statements" },
  { icon: "fa-solid fa-user-plus", text: "Open an account online" },
];

const features = [
  {
    icon: "fa-solid fa-paper-plane",
    title: "Send money",
    text: "Transfer to any Bharat Bank account in seconds, with a clear record of every rupee.",
  },
  {
    icon: "fa-solid fa-receipt",
    title: "Track transactions",
    text: "See your full history, download it as a PDF or get it by email whenever you need.",
  },
  {
    icon: "fa-solid fa-lock",
    title: "Safe by design",
    text: "Password plus one-time code on every login keeps your account in your hands.",
  },
  {
    icon: "fa-solid fa-id-card",
    title: "Manage your profile",
    text: "Update your contact details and keep your account information current.",
  },
];

const schemes = [
  {
    img: "/img1.jpg",
    title: "Pradhan Mantri Jan Dhan Yojana",
    tag: "Financial inclusion",
    href: "https://www.india.gov.in/spotlight/pradhan-mantri-jan-dhan-yojana-pmjdy#tab=tab-1",
    text: "A National Mission on Financial Inclusion with an integrated approach to bring banking services to all households in the country.",
  },
  {
    img: "/img2.jpg",
    title: "PM Kisan Samman Nidhi",
    tag: "Farmers",
    href: "https://y20india.in/pm-kisan-samman-nidhi-yojana/",
    text: "Rs. 6000 per year, in three equal installments, for small and marginal landholder farmer families with up to 2 hectares.",
  },
  {
    img: "/img3.jpg",
    title: "Sukanya Samriddhi Yojana",
    tag: "Girl child",
    href: "https://www.nsiindia.gov.in/(S(ydybfl45zqai3z3troeded45))/InternalPage.aspx?Id_Pk=89",
    text: "A small deposit scheme by the Ministry of Finance exclusively for a girl child, launched under Beti Bachao Beti Padhao.",
  },
  {
    img: "/img8.jpg",
    title: "Kisan Credit Card",
    tag: "Farm credit",
    href: "http://agrilicense.upagriculture.com/pmkisankcc/#/",
    text: "Linked to PM Kisan, farmers can seek a loan of up to Rs. 3 lakh at a 4% interest rate, with easier applications.",
  },
  {
    img: "/img9.jpg",
    title: "Savings account",
    tag: "Learn",
    href: "https://www.rbi.org.in/commonperson/English/scripts/FAQs.aspx?Id=1289",
    text: "Deposit and store your money safely while earning interest on the deposited amount.",
  },
  {
    img: "/img10.jpg",
    title: "What is Bitcoin?",
    tag: "Learn",
    href: "https://www.bitcoin.com/get-started/what-is-bitcoin/",
    text: "The first decentralized cryptocurrency, verified by a peer-to-peer network and recorded on a public ledger.",
  },
];

const segments = [
  {
    img: "/retails-img.jpg",
    title: "Retail banking",
    text: "Loans designed around the milestones of everyday life.",
    items: [
      "Housing loan",
      "Vehicle loan",
      "Education loan",
      "Loan to senior citizens",
    ],
  },
  {
    img: "/MSME-img_0.jpg",
    title: "MSME banking",
    text: "Credit and support to help small businesses grow.",
    items: [
      "MSME banking",
      "Government sponsored schemes",
      "MSE loan policy",
      "Read more",
    ],
  },
];

const gallery = [
  "/img4.jpg",
  "/img5.jpg",
  "/img6.jpg",
  "/img12.jpg",
  "/img13.jpg",
  "/img14.jpg",
];

export default function Body(props) {
  const [user, setUser] = useState({
    id: "",
    password: "",
    username: "",
    userpassword: "",
  });
  const [tab, setTab] = useState("user");
  const [adminLog, setAdminLog] = useState(false);
  const [userLog, setUserLog] = useState(false);
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [otp, setOtp] = useState("");
  const [adpasswordVisible, setAdPasswordVisible] = useState(false);
  const [userpasswordVisible, setUserPasswordVisible] = useState(false);
  const [capVal1, setCapVal1] = useState(null);
  const [capVal2, setCapVal2] = useState(null);

  const navigate = useNavigate();

  const handleInputs = (e) => {
    const { name, value } = e.target;
    setUser((prev) => ({ ...prev, [name]: value }));
  };

  const adsubmit = async (event) => {
    event.preventDefault();
    setAdminLog(true);
    const toastId = toast.loading("Logging in, please wait...", {
      position: "top-center",
    });
    try {
      const res = await axios.post(`${props.api}/admin/login`, user, {
        withCredentials: true,
      });

      toast.dismiss(toastId);

      if (res.data.message === "Login successful") {
        toast.success("Login Successfully", {
          position: "top-center",
          autoClose: 2000,
        });

        navigate("/admdashboard");
      } else {
        setAdminLog(false);
        toast.error("Invalid Id or Password!", {
          position: "top-center",
          autoClose: 2000,
        });
      }
    } catch (e) {
      toast.dismiss(toastId);
      setAdminLog(false);
      toast.error("Something went wrong!", {
        position: "top-center",
        autoClose: 2000,
      });
    }
  };

  const otpSend = async (event) => {
    event.preventDefault();
    setUserLog(true);
    const toastId = toast.loading("Sending OTP, please wait...", {
      position: "top-center",
    });

    try {
      const res = await axios.post(`${props.api}/user/loginOTP`, user);

      if (res.data.message === "OTP sent successfully") {
        setShowOtpPopup(true);
        toast.update(toastId, {
          render: "OTP sent successfully on your registered email id",
          type: "success",
          isLoading: false,
          autoClose: 3000,
        });
      } else {
        setUserLog(false);
        toast.update(toastId, {
          render: res.data || "Failed to send OTP",
          type: "error",
          isLoading: false,
          autoClose: 2000,
        });
      }
    } catch (err) {
      setUserLog(false);
      toast.update(toastId, {
        render: "Something went wrong",
        type: "error",
        isLoading: false,
        autoClose: 2000,
      });
      console.error("OTP Error:", err);
    }
  };

  const ussubmit = async (event) => {
    event.preventDefault();
    setUserLog(true);
    const toastId = toast.loading("Logging in, please wait...", {
      position: "top-center",
    });

    try {
      // the OTP is verified on the server together with the password
      const res = await axios.post(
        `${props.api}/user/login`,
        { ...user, otp },
        { withCredentials: true }
      );

      toast.dismiss(toastId);
      if (res.data === "exist") {
        toast.success("Login Successfully", {
          position: "top-center",
          autoClose: 2000,
        });
        navigate("/userdashboard");
      } else {
        setUserLog(false);
        toast.error(res.data, { position: "top-center" });
      }
    } catch (err) {
      setUserLog(false);
      toast.dismiss(toastId);
      toast.error(err.message, { position: "top-center", autoClose: 2000 });
      console.log(err);
    }
  };

  const closeOtp = () => {
    setShowOtpPopup(false);
    setUserLog(false);
    setOtp("");
  };

  useEffect(() => {
    AOS.init({ duration: 700, once: true });
  }, []);

  return (
    <main className="hm">
      {/* ---------- Hero + login ---------- */}
      <section className="hm-hero">
        <div className="hm-hero-inner">
          <div className="hm-hero-copy">
            <span className="hm-eyebrow">
              <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
              Trusted digital banking
            </span>
            <h1>
              Banking that is simple, secure and <em>always with you.</em>
            </h1>
            <p>
              Open an account, move money and keep track of every transaction
              from one place, protected by password and one-time code.
            </p>
            <div className="hm-hero-actions">
              <NavLink to="/userform" className="hm-btn hm-btn-accent">
                Open an account
                <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
              </NavLink>
              <a href="#login" className="hm-btn hm-btn-ghost">
                Login to your account
              </a>
            </div>
            <ul className="hm-trust">
              {trustPoints.map((t) => (
                <li key={t.text}>
                  <i className={t.icon} aria-hidden="true"></i>
                  {t.text}
                </li>
              ))}
            </ul>
          </div>

          <div className="hm-login" id="login">
            <div className="hm-tabs" role="tablist" aria-label="Login type">
              <button
                type="button"
                role="tab"
                id="tab-user"
                aria-selected={tab === "user"}
                aria-controls="panel-user"
                className={tab === "user" ? "is-active" : ""}
                onClick={() => setTab("user")}
              >
                <i className="fa-solid fa-user" aria-hidden="true"></i>
                Customer
              </button>
              <button
                type="button"
                role="tab"
                id="tab-admin"
                aria-selected={tab === "admin"}
                aria-controls="panel-admin"
                className={tab === "admin" ? "is-active" : ""}
                onClick={() => setTab("admin")}
              >
                <i className="fa-solid fa-user-tie" aria-hidden="true"></i>
                Admin
              </button>
            </div>

            {tab === "user" ? (
              <form
                onSubmit={otpSend}
                role="tabpanel"
                id="panel-user"
                aria-labelledby="tab-user"
              >
                <h2>Welcome back</h2>
                <p className="hm-login-sub">
                  Log in to manage your account. We&apos;ll email you a
                  one-time code to confirm it&apos;s you.
                </p>

                <div className="hm-field">
                  <label htmlFor="username">Username</label>
                  <input
                    type="text"
                    name="username"
                    id="username"
                    value={user.username}
                    autoComplete="username"
                    onChange={handleInputs}
                    required
                  />
                </div>

                <div className="hm-field">
                  <div className="hm-label-row">
                    <label htmlFor="userpassword">Password</label>
                    <NavLink to="/passchg" className="hm-link">
                      Forgot password?
                    </NavLink>
                  </div>
                  <div className="hm-pass">
                    <input
                      type={userpasswordVisible ? "text" : "password"}
                      name="userpassword"
                      id="userpassword"
                      autoComplete="current-password"
                      value={user.userpassword}
                      onChange={handleInputs}
                      required
                    />
                    <button
                      className="hm-eye"
                      type="button"
                      aria-label={
                        userpasswordVisible ? "Hide password" : "Show password"
                      }
                      onClick={() =>
                        setUserPasswordVisible(!userpasswordVisible)
                      }
                    >
                      {userpasswordVisible ? <Eye /> : <EyeOff />}
                    </button>
                  </div>
                </div>

                <div className="hm-captcha">
                  <ReCAPTCHA
                    sitekey={RECAPTCHA_SITEKEY}
                    onChange={(val) => setCapVal2(val)}
                  />
                </div>

                <button
                  type="submit"
                  className="hm-btn hm-btn-primary hm-btn-block"
                  disabled={!capVal2 || userLog}
                >
                  {userLog ? "Please wait..." : "Send OTP & continue"}
                </button>

                <p className="hm-login-foot">
                  New to Bharat Bank?{" "}
                  <NavLink to="/userform" className="hm-link">
                    Open an account
                  </NavLink>
                </p>
              </form>
            ) : (
              <form
                onSubmit={adsubmit}
                role="tabpanel"
                id="panel-admin"
                aria-labelledby="tab-admin"
              >
                <h2>Admin sign in</h2>
                <p className="hm-login-sub">
                  For authorised bank staff only. Manage customers, accounts
                  and transactions.
                </p>

                <div className="hm-field">
                  <label htmlFor="adminid">Admin ID</label>
                  <input
                    type="text"
                    name="id"
                    id="adminid"
                    value={user.id}
                    autoComplete="username"
                    onChange={handleInputs}
                    required
                  />
                </div>

                <div className="hm-field">
                  <label htmlFor="adminpassword">Password</label>
                  <div className="hm-pass">
                    <input
                      type={adpasswordVisible ? "text" : "password"}
                      name="password"
                      id="adminpassword"
                      autoComplete="current-password"
                      value={user.password}
                      onChange={handleInputs}
                      required
                    />
                    <button
                      className="hm-eye"
                      type="button"
                      aria-label={
                        adpasswordVisible ? "Hide password" : "Show password"
                      }
                      onClick={() => setAdPasswordVisible(!adpasswordVisible)}
                    >
                      {adpasswordVisible ? <Eye /> : <EyeOff />}
                    </button>
                  </div>
                </div>

                <div className="hm-captcha">
                  <ReCAPTCHA
                    sitekey={RECAPTCHA_SITEKEY}
                    onChange={(val) => setCapVal1(val)}
                  />
                </div>

                <button
                  type="submit"
                  className="hm-btn hm-btn-primary hm-btn-block"
                  disabled={!capVal1 || adminLog}
                >
                  {adminLog ? "Please wait..." : "Login"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ---------- What you can do ---------- */}
      <section className="hm-section">
        <div className="hm-wrap">
          <header className="hm-head" data-aos="fade-up">
            <span className="hm-kicker">Why Bharat Bank</span>
            <h2>Everything you need, nothing you don&apos;t</h2>
            <p>
              Everyday banking, made clear. Here is what you can do the moment
              you log in.
            </p>
          </header>
          <div className="hm-features">
            {features.map((f, i) => (
              <article
                className="hm-feature"
                key={f.title}
                data-aos="fade-up"
                data-aos-delay={i * 80}
              >
                <span className="hm-feature-icon">
                  <i className={f.icon} aria-hidden="true"></i>
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Segments ---------- */}
      <section className="hm-section hm-section-alt">
        <div className="hm-wrap">
          <header className="hm-head" data-aos="fade-up">
            <span className="hm-kicker">Banking for everyone</span>
            <h2>Solutions for people and businesses</h2>
          </header>
          <div className="hm-segments">
            {segments.map((s) => (
              <article className="hm-segment" key={s.title} data-aos="fade-up">
                <img src={s.img} alt="" loading="lazy" />
                <div className="hm-segment-body">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <ul>
                    {s.items.map((item) => (
                      <li key={item}>
                        <i
                          className="fa-solid fa-circle-check"
                          aria-hidden="true"
                        ></i>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Schemes ---------- */}
      <section className="hm-section">
        <div className="hm-wrap">
          <header className="hm-head" data-aos="fade-up">
            <span className="hm-kicker">Schemes &amp; learning</span>
            <h2>Government schemes and banking basics</h2>
            <p>Explore programmes that can help you save, borrow and grow.</p>
          </header>
          <div className="hm-schemes">
            {schemes.map((s) => (
              <a
                className="hm-scheme"
                key={s.title}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                data-aos="fade-up"
              >
                <div className="hm-scheme-img">
                  <img src={s.img} alt="" loading="lazy" />
                  <span className="hm-chip">{s.tag}</span>
                </div>
                <div className="hm-scheme-body">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <span className="hm-more">
                    Learn more
                    <i
                      className="fa-solid fa-arrow-up-right-from-square"
                      aria-hidden="true"
                    ></i>
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Gallery ---------- */}
      <section className="hm-section hm-section-alt">
        <div className="hm-wrap">
          <div
            id="homeGallery"
            className="carousel slide hm-gallery"
            data-bs-ride="carousel"
            data-aos="fade-up"
          >
            <div className="carousel-indicators">
              {gallery.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  data-bs-target="#homeGallery"
                  data-bs-slide-to={i}
                  className={i === 0 ? "active" : ""}
                  aria-current={i === 0 ? "true" : undefined}
                  aria-label={`Slide ${i + 1}`}
                ></button>
              ))}
            </div>
            <div className="carousel-inner">
              {gallery.map((src, i) => (
                <div
                  key={src}
                  className={`carousel-item${i === 0 ? " active" : ""}`}
                >
                  <img src={src} alt={`Bharat Bank gallery ${i + 1}`} />
                </div>
              ))}
            </div>
            <button
              className="carousel-control-prev"
              type="button"
              data-bs-target="#homeGallery"
              data-bs-slide="prev"
            >
              <span
                className="carousel-control-prev-icon"
                aria-hidden="true"
              ></span>
              <span className="visually-hidden">Previous</span>
            </button>
            <button
              className="carousel-control-next"
              type="button"
              data-bs-target="#homeGallery"
              data-bs-slide="next"
            >
              <span
                className="carousel-control-next-icon"
                aria-hidden="true"
              ></span>
              <span className="visually-hidden">Next</span>
            </button>
          </div>
        </div>
      </section>

      {/* ---------- Final call to action ---------- */}
      <section className="hm-cta" data-aos="fade-up">
        <div className="hm-cta-inner">
          <div>
            <h2>Ready to bank the Bharat Bank way?</h2>
            <p>Open your account online in a few minutes. No queues.</p>
          </div>
          <NavLink to="/userform" className="hm-btn hm-btn-accent hm-btn-lg">
            Open an account
            <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </NavLink>
        </div>
      </section>

      {/* ---------- OTP dialog ---------- */}
      {showOtpPopup && (
        <div className="hm-modal" role="presentation">
          <form
            className="hm-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="otp-title"
            onSubmit={ussubmit}
          >
            <span className="hm-modal-icon">
              <i className="fa-solid fa-envelope-circle-check" aria-hidden="true"></i>
            </span>
            <h2 id="otp-title">Enter your OTP</h2>
            <p>
              We emailed a 6-digit code to your registered email address. It
              expires in 10 minutes.
            </p>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="hm-otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="······"
              aria-label="One-time password"
              autoFocus
              required
            />
            <button
              type="submit"
              className="hm-btn hm-btn-primary hm-btn-block"
              disabled={otp.length < 6}
            >
              Verify & login
            </button>
            <button
              type="button"
              className="hm-btn hm-btn-plain hm-btn-block"
              onClick={closeOtp}
            >
              Cancel
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
