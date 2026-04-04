import React from 'react';
import { Navbar as BSNavbar, Nav, Container, NavDropdown } from 'react-bootstrap';
import { Link } from 'react-router-dom';

function Navbar({ user, onLogout }) {
  return (
    <BSNavbar bg="dark" variant="dark" expand="lg" className="navbar-custom">
      <Container>
        <BSNavbar.Brand as={Link} to="/">TREN</BSNavbar.Brand>
        <BSNavbar.Toggle aria-controls="navbar-nav" />
        <BSNavbar.Collapse id="navbar-nav">
          <Nav className="ms-auto">
            {user ? (
              <>
                <Nav.Link as={Link} to="/chat">💬 AI Trainer</Nav.Link>
                <Nav.Link as={Link} to="/nutrition">🍽️ Nutrition</Nav.Link>
                <NavDropdown title={`👤 ${user.username}`} id="user-dropdown">
                  <NavDropdown.Item onClick={onLogout}>Logout</NavDropdown.Item>
                </NavDropdown>
              </>
            ) : (
              <>
                <Nav.Link as={Link} to="/login">Login</Nav.Link>
                <Nav.Link as={Link} to="/register">Register</Nav.Link>
              </>
            )}
          </Nav>
        </BSNavbar.Collapse>
      </Container>
    </BSNavbar>
  );
}

export default Navbar;
