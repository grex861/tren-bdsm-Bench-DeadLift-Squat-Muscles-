import React from 'react';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <Container>
      <div className="hero">
        <h1>TREN</h1>
        <p>Your AI-powered fitness trainer. Get personalized nutrition plans, workout advice, and coaching — all from one intelligent bot.</p>
        <div className="d-flex gap-3 justify-content-center flex-wrap">
          <Button as={Link} to="/register" className="btn-tren btn-lg">
            Get Started Free
          </Button>
          <Button as={Link} to="/login" className="btn-outline-tren btn-lg">
            Login
          </Button>
        </div>
      </div>

      <Row className="g-4 mb-5">
        <Col md={4}>
          <div className="card-tren h-100 text-center">
            <div style={{ fontSize: '2.5rem' }}>💬</div>
            <h4 className="mt-3">AI Fitness Coach</h4>
            <p style={{ color: 'var(--text-secondary)' }}>
              Chat with our AI trainer anytime. Get advice on exercises, form, programming, and more.
            </p>
          </div>
        </Col>
        <Col md={4}>
          <div className="card-tren h-100 text-center">
            <div style={{ fontSize: '2.5rem' }}>🍽️</div>
            <h4 className="mt-3">Nutrition Plans</h4>
            <p style={{ color: 'var(--text-secondary)' }}>
              Calculate your daily macros based on your body metrics and goals — cut, bulk, or maintain.
            </p>
          </div>
        </Col>
        <Col md={4}>
          <div className="card-tren h-100 text-center">
            <div style={{ fontSize: '2.5rem' }}>📊</div>
            <h4 className="mt-3">Track Progress</h4>
            <p style={{ color: 'var(--text-secondary)' }}>
              More features coming soon — workout logging, progress charts, and personalized programs.
            </p>
          </div>
        </Col>
      </Row>

      <div className="card-tren text-center p-4">
        <h3 style={{ color: 'var(--accent)' }}>🏋️ Bench · Deadlift · Squat · Muscles</h3>
        <p className="mb-0" style={{ color: 'var(--text-secondary)' }}>
          Named after the big lifts that matter. We keep it simple: train hard, eat right, recover well.
        </p>
      </div>
    </Container>
  );
}

export default Home;
